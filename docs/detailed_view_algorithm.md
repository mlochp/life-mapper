# Life Mapper: detailed view algorithm (pseudocode)

Draft v0.1. Builds the detailed view for one individual. It follows the prototype's data model (evidence, skills, roles, life context, audience views) and adds what the live service will need (task-level AI data, labour data, career ladders).

Tags used below: `[SEQ]` a step that runs in order, `[SEL]` an if-then decision, `[LOOP]` a repeated set of steps.

## Where each structure appears

| Structure | Where |
|---|---|
| Sequencing | `build_detailed_view`: steps 1 to 13, in order |
| Selection | consent and age gates, cold start, evidence quality, context supports, AI pattern, stay/promote/pay branches, audience filter |
| Repetition | evidence loop, skill scoring loop, role loop, AI task loop, plan-building loop, verification retry loop, update loop |

## Constants

```
PRESENT          = 0.30      # a skill counts as held at or above this
STRONG           = 0.80
SOURCE_WEIGHT    = { transcript: 1.0, certificate: 1.0, digital: 0.85, reference: 0.70, self: 0.40 }
UNVERIFIED       = 0.40      # cap for anything not yet verified
AI_HIGH          = 65        # exposure score 0..100
AI_MED           = 40
READY_FOR_STEP   = 0.70      # readiness needed to call a role "within reach"
MAX_PLAN_STEPS   = 6
MAX_VERIFY_TRIES = 5
MAX_PROMPTS      = 3
```

## Main algorithm

```
FUNCTION build_detailed_view(person_id, audience, options)
    # options: target_role?, current_role?, horizon_months (default 12), ai_scenario (SLOW | BASE | FAST)

    # ---- STEP 1 [SEQ]: check permission ----
    consent = load_consent(person_id)
    IF NOT consent.allows(audience) THEN                                   # [SEL]
        RETURN denied_view("No consent for this audience")
    END IF
    person = load_profile(person_id)
    IF person.age < MIN_AGE AND NOT consent.guardian_approved THEN         # [SEL]
        RETURN pending_guardian_view()
    END IF

    # ---- STEP 2 [SEQ]: load data ----
    evidence = load_evidence(person_id)
    context  = load_context(person_id)
    IF context IS EMPTY THEN context = neutral_context()                   # [SEL] never block on missing context
    ref = load_reference_data(latest_version)
        # skill tree, roles, role paths, task profiles, AI impact data,
        # labour data (demand trend, pay ranges), career ladders, skill pay premiums
    warnings = []

    # ---- STEP 3 [SEQ]: refresh pending checks, then clean evidence ----
    CALL refresh_verifications(evidence)                                   # see loop below
    FOR EACH item IN evidence DO                                           # [LOOP]
        IF is_duplicate(item, evidence) THEN merge(item)
        IF item.skills IS EMPTY THEN item.skills = map_to_skills(item.text)
            # keyword rules now, a reviewed model later; always mark auto_mapped = TRUE
        IF item.expiry < today THEN item.status = EXPIRED
        ELSE IF item.type != "self" AND NOT item.verified THEN item.status = UNVERIFIED
        ELSE item.status = ACTIVE
    END FOR
    usable = items IN evidence WHERE status != EXPIRED OR item.counts_after_expiry

    # ---- STEP 4 [SEQ]: score every skill from evidence ----
    FOR EACH skill IN ref.skills DO score[skill] = 0                       # [LOOP]
    FOR EACH item IN usable DO                                             # [LOOP]
        weight = item.verified ? SOURCE_WEIGHT[item.type] : MIN(UNVERIFIED, SOURCE_WEIGHT[item.type])
        IF item.progress IS KNOWN THEN weight = weight * (0.5 + 0.5 * item.progress)
        weight = weight * freshness(item.date, half_life(skill))           # older evidence counts a little less
        FOR EACH skill IN item.skills DO                                   # [LOOP]
            score[skill] = 1 - (1 - score[skill]) * (1 - weight)           # evidence combines, never exceeds 1
        END FOR
    END FOR
    held = skills WHERE score >= PRESENT
    # Life context is NOT used in this step or in any skill score.

    # ---- STEP 5 [SEQ]: cold start and confidence ----
    IF COUNT(held) = 0 THEN                                                # [SEL] nothing to map yet
        shown = 0
        WHILE COUNT(held) = 0 AND shown < MAX_PROMPTS AND NOT person.declined_prompts DO   # [LOOP]
            show_guided_prompt(next_prompt(shown))                         # e.g. "add one thing you have done"
            held = rescore_after_new_input()
            shown = shown + 1
        END WHILE
        IF COUNT(held) = 0 THEN RETURN early_view(person, suggested_first_steps(), warnings)
    END IF
    confidence = coverage(verified_share(usable), evidence_count, evidence_age)   # HIGH | MEDIUM | LOW
    IF confidence = LOW THEN warnings.ADD("Most evidence is unverified or old")   # [SEL]

    # ---- STEP 6 [SEQ]: capability by area ----
    FOR EACH branch IN ref.branches DO                                     # [LOOP]
        fluency[branch] = ROUND(5 * COUNT(held IN branch) / COUNT(ref.skills IN branch))
    END FOR

    # ---- STEP 7 [SEQ]: score every role ----
    FOR EACH role IN ref.roles DO                                          # [LOOP]
        needed  = role.required_skills
        have    = needed WHERE score >= PRESENT
        weak    = have WHERE score < STRONG
        missing = needed MINUS have
        readiness = AVERAGE( MIN(1, score[s] / STRONG) FOR s IN needed )
        unlocked  = (missing IS EMPTY)
        transfer  = FOR EACH s IN have: { skill: s, because: evidence_titles_for(s), strength: score[s] }
        credentials_counting = usable WHERE type IN (transcript, certificate, digital, reference) AND skills OVERLAP needed
        results[role] = { readiness, unlocked, have, weak, missing, transfer, credentials_counting }
    END FOR

    # ---- STEP 8 [SEQ]: supports from life context (capacity, not capability) ----
    FOR EACH role IN results DO                                            # [LOOP]
        supports = []
        FOR EACH demand IN role.demands DO                                 # [LOOP]
            IF demand IN context.adjustments THEN supports.ADD(ref.adjustment_text[demand])   # [SEL]
        END FOR
        IF context.money_pressure = HIGH AND role.training_cost > 0 THEN   # [SEL]
            supports.ADD("Look for free or funded training first")
        END IF
        pace = MAX(1, FULL_TIME_HOURS / context.hours_per_week)            # longer timelines, never lower scores
        results[role].supports = supports
        results[role].pace_factor = pace
        results[role].fit_label = IF supports IS EMPTY THEN "Good fit as is"
                                  ELSE IF COUNT(supports) = 1 THEN "Fits with adjustments"
                                  ELSE "Fits with a support plan"
    END FOR

    # ---- STEP 9 [SEQ]: AI impact for each role ----
    FOR EACH role IN results DO                                            # [LOOP]
        results[role].ai = assess_ai_impact(person, role, score, ref, options.ai_scenario)
    END FOR

    # ---- STEP 10 [SEQ]: shortlist ----
    candidates = results SORTED BY (unlocked DESC, readiness DESC)
    shortlist  = TOP 8 OF candidates
    IF options.target_role NOT IN shortlist THEN shortlist.ADD(options.target_role)   # [SEL] always show the chosen role
    # Ranking uses capability, readiness and AI outlook only. Context never reorders it.

    # ---- STEP 11 [SEQ]: build routes and AI-assisted career plans ----
    FOR EACH role IN shortlist DO                                          # [LOOP]
        role.plan = build_plan(role, context, ref)
        IF role = options.target_role OR role.unlocked THEN
            role.progression = ai_career_assist(person, options.current_role, role, score, ref)
        END IF
    END FOR

    # ---- STEP 12 [SEQ]: fairness check ----
    ranks_actual  = rank(results)
    ranks_neutral = rank(recompute_without_context(results))
    IF ranks_actual != ranks_neutral THEN                                  # [SEL] context must never change ranking
        log_defect("context affected ranking")
        results = recompute_without_context(results)
    END IF

    # ---- STEP 13 [SEQ]: apply the audience view, log, return ----
    view = assemble(person, fluency, shortlist, warnings, confidence)
    view = apply_audience(view, audience)
    log_access(person_id, audience, today)
    RETURN view
END FUNCTION
```

## Verification retry loop

```
FUNCTION refresh_verifications(evidence)
    FOR EACH item IN evidence WHERE item.check_requested AND NOT item.verified DO       # [LOOP]
        tries = 0
        REPEAT                                                                         # [LOOP]
            reply = ask_issuer(item)
            IF reply.confirmed THEN item.verified = TRUE
            ELSE IF reply.rejected THEN item.status = REJECTED; BREAK                  # [SEL]
            ELSE tries = tries + 1; wait(backoff(tries))                               # no reply yet
        UNTIL item.verified OR tries >= MAX_VERIFY_TRIES
        IF NOT item.verified AND item.status != REJECTED THEN
            item.status = PENDING
            schedule_reminder(item)                                                    # try again later, never blocks the view
        END IF
    END FOR
END FUNCTION
```

## Building the upskilling plan

```
FUNCTION build_plan(role, context, ref)
    plan = []
    hours_left = context.hours_per_week * weeks_in(options.horizon_months)
    gaps = role.missing + role.weak
    SORT gaps BY (unlocks_most_roles DESC, effort ASC)

    WHILE gaps IS NOT EMPTY AND hours_left > 0 AND COUNT(plan) < MAX_PLAN_STEPS DO     # [LOOP]
        gap = REMOVE_FIRST(gaps)
        IF gap IN role.weak THEN                                                       # [SEL]
            step = "Add verified evidence for " + gap          # a certificate, reference or second source
        ELSE
            step = cheapest_route(gap, ref.learning_routes, context)
            IF context.money_pressure = HIGH THEN step = prefer_free_or_funded(step)   # [SEL]
            parent = nearest_held_skill(gap)                    # skills it grows from
            step.note = "Builds on " + parent
        END IF
        IF step.hours > hours_left THEN                                                # [SEL]
            step = smaller_step(step)
            IF step IS NONE THEN plan.ADD("Later: " + gap); CONTINUE
        END IF
        plan.ADD(step)
        hours_left = hours_left - step.hours
        gaps = gaps + newly_reachable_gaps(gap)                 # building one skill can open the next
    END WHILE

    IF role.training_level != NONE AND NO credential_counting IS A CERTIFICATE THEN    # [SEL]
        plan.ADD("Qualification: " + role.training_level)
    END IF
    plan.ADD("Proof to build: " + role.proof)
    RETURN plan
END FUNCTION
```

## AI impact on a role

```
FUNCTION assess_ai_impact(person, role, score, ref, scenario)
    tasks = ref.task_profile[role]
        # each task: { name, time_share, automation 0..1, augmentation 0..1, human_edge 0..1 }
    IF tasks IS MISSING THEN                                                           # [SEL]
        RETURN coarse_assessment(ref.role_meta[role], confidence = LOW)
    END IF

    # --- role-level scores ---
    exposure = 0; augmentation = 0; human_edge = 0
    FOR EACH t IN tasks DO                                                             # [LOOP]
        exposure     = exposure     + t.time_share * t.automation
        augmentation = augmentation + t.time_share * t.augmentation
        human_edge   = human_edge   + t.time_share * t.human_edge
    END FOR
    exposure = exposure * speed_factor(scenario)             # SLOW 0.7, BASE 1.0, FAST 1.3, capped at 100
    trend = ref.labour[role].demand_trend                     # GROWING | STABLE | DECLINING | UNKNOWN

    # --- pattern ---
    IF exposure >= AI_HIGH AND augmentation < AI_MED THEN pattern = "MOSTLY_AUTOMATED_TASKS"
    ELSE IF exposure >= AI_HIGH THEN pattern = "RESHAPED"
    ELSE IF exposure < AI_MED AND augmentation >= AI_MED THEN pattern = "BOOSTED"
    ELSE IF exposure < AI_MED THEN pattern = "LARGELY_HUMAN_LED"
    ELSE pattern = "MIXED"
    END IF

    # --- how AI may hurt this role [SEL + LOOP] ---
    negatives = []
    FOR EACH t IN tasks WHERE t.automation >= 0.6 SORTED BY (time_share * automation) DESC DO   # [LOOP]
        negatives.ADD({ task: t.name, effect: "Likely to be done mostly by AI",
                        your_skills_affected: person_skills_used_in(t, score) })
    END FOR
    IF role.level = ENTRY AND COUNT(negatives) >= 2 THEN
        negatives.ADD("Fewer entry-level openings if junior tasks are automated")              # [SEL]
    END IF
    IF exposure >= AI_HIGH AND trend IN (DECLINING, STABLE) THEN
        negatives.ADD("Pay or hours pressure as routine work becomes cheaper")                 # [SEL]
    END IF
    IF COUNT(negatives) >= 3 THEN negatives.ADD("Roles may merge into broader jobs")           # [SEL]

    # --- how AI may help this role [SEL + LOOP] ---
    positives = []
    FOR EACH t IN tasks WHERE t.augmentation >= 0.6 DO                                         # [LOOP]
        positives.ADD({ task: t.name, benefit: "AI can speed up drafts, checks or analysis" })
    END FOR
    FOR EACH n IN ref.ai_new_tasks[role] DO                                                    # [LOOP]
        positives.ADD({ new_task: n })                        # e.g. reviewing AI output, preparing data, explaining results
    END FOR
    IF trend = GROWING THEN positives.ADD("Demand is growing alongside AI use")                # [SEL]
    IF ref.emerging_roles[role] IS NOT EMPTY THEN positives.ADD(ref.emerging_roles[role])      # [SEL]

    # --- how this person is placed ---
    relied_on = person's held skills required by role
    personal_exposure = AVERAGE( ref.skill_ai_exposure[s] FOR s IN relied_on )
    IF personal_exposure > exposure + 10 THEN position = "More exposed than the role average"  # [SEL]
    ELSE IF personal_exposure < exposure - 10 THEN position = "Better placed than the role average"
    ELSE position = "About average"
    END IF

    confidence = IF tasks.updated within 12 months THEN MEDIUM ELSE LOW
    RETURN { pattern, exposure, augmentation, human_edge, trend, negatives, positives, position,
             confidence, note: "A judgement from stated assumptions, not a forecast" }
END FUNCTION
```

## AI helping someone stay, move up or earn more

```
FUNCTION ai_career_assist(person, current_role, role, score, ref)
    out = { stay: [], promotion: [], pay: [], cautions: [] }
    ai = role.ai

    # ---- STAY IN THE CAREER ----
    IF current_role IS KNOWN AND current_role = role THEN
        IF ai.pattern IN (MOSTLY_AUTOMATED_TASKS, RESHAPED) THEN                              # [SEL] role under pressure
            out.stay.ADD("Shift time toward tasks where people keep the edge")
            FOR EACH n IN ai.negatives DO                                                      # [LOOP]
                tool = ref.ai_tools_for(n.task)
                IF tool EXISTS THEN out.stay.ADD("Use " + tool + " for " + n.task + " and own the review")
            END FOR
            pivots = adjacent_roles(role) WHERE skill_overlap >= READY_FOR_STEP AND exposure < ai.exposure
            IF pivots IS NOT EMPTY THEN out.stay.ADD("Same-field pivots: " + pivots)           # [SEL]
            ELSE out.stay.ADD("Look wider: roles sharing your strongest skills")
        ELSE IF ai.pattern IN (BOOSTED, LARGELY_HUMAN_LED) THEN
            out.stay.ADD("Adopt tools that remove routine work and keep your core skills current")
        ELSE
            out.stay.ADD("Learn the tools used for the most automatable tasks")
        END IF
        out.stay.ADD("Keep a record of work done with AI and the results it produced")
    END IF

    # ---- PROMOTION ----
    next = ref.ladder.next(role)
    IF next IS NONE THEN                                                                       # [SEL]
        out.promotion.ADD("No set next level. Compare lateral moves to higher-level roles")
    ELSE
        gap = score_role(next, score)
        IF gap.readiness >= READY_FOR_STEP THEN
            out.promotion.ADD("Ready to apply: gather proof of impact for " + next.name)
        ELSE
            out.promotion.ADD("Build: " + gap.missing + gap.weak)
        END IF
        FOR EACH lever IN ref.promotion_levers DO                                              # [LOOP]
            # examples: automate admin to free time for visible work; draft business cases and analysis with AI;
            # practise presentations and interviews; learn to supervise and check AI output; mentor others on tools
            IF lever.applies_to(role, gap) THEN out.promotion.ADD(lever)
        END FOR
        IF "supervising AI output" IN next.required_skills AND NOT held THEN                   # [SEL]
            out.promotion.ADD("Add evidence of reviewing and correcting AI work")
        END IF
    END IF

    # ---- PAY INCREASE ----
    pay = ref.labour[role].pay_range                                                           # may be missing
    levers = []
    FOR EACH skill IN ref.pay_premium_skills[role] DO                                          # [LOOP]
        IF score[skill] < PRESENT THEN levers.ADD("Build " + skill + " (linked to higher pay)")
        ELSE IF score[skill] < STRONG THEN levers.ADD("Verify " + skill + " to use it in pay talks")
    END FOR
    IF ai_tool_fluency(person) = LOW AND ref.ai_fluency_premium[role] EXISTS THEN              # [SEL]
        levers.ADD("Build and show AI tool skills for this role")
    END IF
    IF person.has_time_saved_evidence THEN levers.ADD("Present measured time or quality gains")
    higher = adjacent_roles(role) WHERE median_pay > median_pay(role) AND readiness >= READY_FOR_STEP
    IF higher IS NOT EMPTY THEN levers.ADD("Move to: " + higher)                                # [SEL]
    IF pay IS KNOWN THEN levers.ADD("Benchmark against " + pay.range + " when negotiating")
    ELSE out.cautions.ADD("No pay data for this role, so pay levers are skills only")
    out.pay = levers

    # ---- GUARDRAILS ----
    out.cautions.ADD("These are options, not promises of promotion, pay or job security")
    out.cautions.ADD("Check your workplace's AI and data rules before using any tool at work")
    out.cautions.ADD("Do not paste personal or confidential records into outside AI tools")
    RETURN out
END FUNCTION
```

## Audience view

```
FUNCTION apply_audience(view, audience)
    SWITCH audience
        CASE INDIVIDUAL:   keep everything
        CASE GUARDIAN:     keep everything; hide private notes unless the person allowed them
        CASE SCHOOL:       hide private notes and money details; keep supports, skills, paths, upskilling
        CASE ORGANISATION: keep verified evidence and capability only
                           drop life context, personal AI position, and stay/promotion/pay plans   # employers must not see these
        CASE GOVERNMENT:   drop name, exact age and free text; keep bands and counts
                           (small groups are merged so no one can be singled out)
    END SWITCH
    IF audience != INDIVIDUAL THEN view = remove_fields_not_shared(view, person.sharing_choices)   # [SEL]
    RETURN view
END FUNCTION
```

## Repeating when new information arrives

```
FUNCTION keep_view_current(person_id)
    WHILE update_queue(person_id) IS NOT EMPTY DO                           # [LOOP]
        update = POP(update_queue)       # issuer reply, new evidence, edited context, new reference data
        apply(update)
        changed = recompute_affected_scores()
        REPEAT                                                              # [LOOP] new skills can unlock more roles
            changed = recompute_roles_and_plans(changed)
        UNTIL changed IS EMPTY OR iterations >= 5
        notify(person_id, summary_of_changes)
    END WHILE
END FUNCTION
```

## Data this algorithm needs that the prototype does not have yet

- Task-level data per role (time share, automation, augmentation, human edge) with a named source and update date.
- Demand trend and pay ranges per role and region.
- Career ladders (next level for each role) and skills linked to higher pay.
- A list of AI tools that fit each task, and rules for when they are suitable.
- Reviewed skill matching, rather than keywords only.

## Design rules built into the steps

1. Life context changes supports and pace only. Step 12 checks that it never changes ranking.
2. Every AI statement carries a confidence level and the line that it is a judgement, not a forecast.
3. Missing data lowers confidence and shows a note. It never blocks the view.
4. Employers and government never see personal AI position or pay and promotion plans.
5. Auto-mapped skills are marked and can be edited by the person.
