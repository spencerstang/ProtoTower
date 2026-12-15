import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import styles from "./approach.module.css";
export const metadata = {
  title: "Our Approach",
  description:
    "How ProtoTower studies combinations of practices, measures progress and explores what works in daily life.",
};
export default function ApproachPage() {
  return (
    <main id="main-content">
      <SiteHeader />
      <article className={styles["charter"]}>
        <p className="eyebrow">The ProtoTower charter · December 2026</p>
        <h1>How we learn what works</h1>
        <nav aria-label="In this charter">
          <a href="#tower">What’s a tower?</a>
          <a href="#example">A worked example</a>
          <a href="#results">Reading results</a>
          <a href="#experiments">Future experiments</a>
        </nav>
        <p>
          Imagine you want to spend more time reading. You try leaving a book on your pillow. Most
          nights you move it to the nightstand and reach for your phone. Then you start charging
          your phone in the kitchen. A month later, you’re reading most nights.
        </p>
        <p>
          Was it the book, the phone, or the combination? Would moving the phone have been enough on
          its own?
        </p>
        <p>
          You can have a good reason to keep doing both while those questions are still open.{" "}
          <strong>
            That gap between knowing what to keep doing and knowing exactly why it helped is where
            ProtoTower begins.
          </strong>
        </p>
        <p>
          Today, you can use ProtoTower to track what you try and what changes. Over time, we want
          people to be able to pool observations by choice and volunteer for randomized comparisons
          of entire towers. Those experiments are a future goal. This charter explains how each kind
          of evidence could help you decide what to try next.
        </p>
        <h2>From a good story to a testable idea</h2>
        <p>
          “I started leaving my phone in the kitchen and now I read every night” is a good reason to
          get curious. What we rarely hear is how many people tried the same thing, how often they
          read before, or how many quietly gave up.
        </p>
        <p>
          We can learn more by agreeing in advance on what to measure and recording disappointments
          as carefully as successes. When a promising pattern keeps turning up, we can ask a harder
          question. Would people have done better if they’d been given a different plan?
        </p>
        <p>
          Our <strong>80/20 aspiration</strong> is to get much of the practical value of formal
          research with a fraction of the effort and cost. The numbers express a design goal. We
          haven’t measured how much time or money this approach saves, or how often it leads to
          better decisions.
        </p>
        <h2 id="tower">Why give the combination a name?</h2>
        <p>
          A <strong>protocol</strong> is a specific practice you can repeat. A{" "}
          <strong>tower</strong> is a combination of two or more distinct protocols you use together
          to pursue one goal. We give the combination a name so we can ask how well it works as a
          whole.
        </p>
        <p>
          A single protocol can have many steps. Finding a charger, plugging it in and setting the
          phone down are all part of charging your phone outside the bedroom. Putting a book on your
          pillow is a separate practice. You could reasonably keep either one if you dropped the
          other.
        </p>
        <p>
          That’s a useful way to decide where one protocol ends and another begins. If you have only
          one practice worth trying, start there. There’s no reason to add busywork just to call it
          a tower.
        </p>
        <p>
          Sometimes the most useful discovery is that two practices fit together. One makes the book
          easy to pick up. The other makes the phone a little harder to reach. Sometimes the
          opposite happens. A third practice, like writing a summary after every chapter, might make
          reading feel like homework. <strong>A simpler tower can be a better tower.</strong>
        </p>
        <h2 id="example">How to give a tower a fair try</h2>
        <p>
          Start with a change you’d care about even if you never opened ProtoTower again. Then
          decide what you’d be willing to do and how you’ll recognize progress.
        </p>
        <p>
          Here’s one way to turn the reading idea into a plan. All numbers in this charter are
          illustrative.
        </p>
        <div role="region" aria-label="A four-week reading plan" tabIndex={0}>
          <table>
            <caption>A four-week reading plan</caption>
            <thead>
              <tr>
                <th scope="col">Question</th>
                <th scope="col">One reader’s plan</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">What’s my goal?</th>
                <td>Read for pleasure more often before bed.</td>
              </tr>
              <tr>
                <th scope="row">Where am I starting?</th>
                <td>In the past two weeks, I read for at least 20 minutes on 4 of 14 nights.</td>
              </tr>
              <tr>
                <th scope="row">What will I try?</th>
                <td>
                  Put a book on my pillow after dinner and charge my phone in the kitchen overnight.
                </td>
              </tr>
              <tr>
                <th scope="row">What will I record?</th>
                <td>Each morning, note which practices I followed and how many minutes I read.</td>
              </tr>
              <tr>
                <th scope="row">What would count as success?</th>
                <td>
                  Read for at least 20 minutes on 10 of the final 14 nights of a four-week trial.
                </td>
              </tr>
              <tr>
                <th scope="row">When will I decide?</th>
                <td>
                  At the end of week four, review the results and how the routine fit into my
                  evenings.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Notice that you could follow both protocols perfectly and still read for zero minutes.
          Recording what you did separately from what happened lets you see that difference. It also
          lets you notice when you reached the goal on a night you skipped both practices.
        </p>
        <p>
          If you don’t know your starting point, you can still track whether you reach a target. Be
          candid about how much improvement you can estimate. If you miss a check-in, leave it
          unknown. Recording zero would say you knew you hadn’t read.
        </p>
        <h3>What would you do with the result?</h3>
        <p>
          Suppose you read for at least 20 minutes on 9 nights, fell short on 3 and forgot to record
          2. You have evidence of progress over your starting point. Did you reach 10? You can’t
          tell. The true count is somewhere between 9 and 11.
        </p>
        <p>
          You might keep the routine because you enjoyed those evenings. You might try another two
          weeks because you were on vacation for part of the first trial. Or you might keep the
          phone in the kitchen and see whether you still need the book on your pillow.
        </p>
        <p>
          If you change the plan, mark when it changed and keep the earlier results attached to the
          earlier version. In that last example you’d be trying a single protocol. Knowing whether
          the simpler routine holds up could save you effort every evening.
        </p>
        <h2 id="results">What can we learn from one another?</h2>
        <p>
          A useful comparison begins with a shared question. Among people who wanted to read more,
          started at a similar level and used the same target over four weeks, how often did each
          approach meet the target?
        </p>
        <p>
          Here’s how we’d want a future comparison to look. These are fictional groups, with one
          attempt per person. Everyone who started stays visible.
        </p>
        <div role="region" aria-label="Three approaches to reading more" tabIndex={0}>
          <table>
            <caption>Three approaches to reading more</caption>
            <thead>
              <tr>
                <th scope="col">Approach</th>
                <th scope="col">Started</th>
                <th scope="col">Met target</th>
                <th scope="col">Fell short</th>
                <th scope="col">Result unknown</th>
                <th scope="col">Success among known results</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Book on pillow</th>
                <td>20</td>
                <td>8</td>
                <td>8</td>
                <td>4</td>
                <td>8 of 16 (50%)</td>
              </tr>
              <tr>
                <th scope="row">Phone in kitchen</th>
                <td>20</td>
                <td>12</td>
                <td>6</td>
                <td>2</td>
                <td>12 of 18 (67%)</td>
              </tr>
              <tr>
                <th scope="row">Both together</th>
                <td>20</td>
                <td>9</td>
                <td>0</td>
                <td>11</td>
                <td>9 of 9 (100%)</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          It’s tempting to declare the tower a winner. Look again at the 11 people whose results are
          missing. If all fell short, only 9 of 20 starters met the target. If all succeeded, 20 of
          20 did. The phone alone already has 12 confirmed successes.
        </p>
        <p>
          <strong>The first thing we’d want to learn is what happened to those 11 people.</strong>{" "}
          Did the routine take too much effort? Did they stop tracking once reading became a habit?
          Either possibility would change how we interpret the result.
        </p>
        <p>
          Perfect success and complete failure both deserve attention. We’d look for the pattern
          again in another group, show how many different people contributed, and distinguish a
          person’s repeated attempts from independent experiences. We’d also report how far people
          moved toward their goals. Someone who went from zero nights to nine made a substantial
          change even though they missed the target.
        </p>
        <p>
          When we compare approaches, we want to show both how they rank and how often they succeed.
          Even the best available option might work infrequently. And when the goals, starting
          points, measures or follow-up periods differ too much, it makes sense to leave the
          approaches unranked.
        </p>
        <h2>How much can we conclude?</h2>
        <p>
          People choose their routines for reasons that can also affect their results. Someone who
          can leave a phone in the kitchen may have very different evenings from someone who needs
          to be reachable overnight. Even a large collection of check-ins can leave those
          differences unresolved.
        </p>
        <p>Different questions call for different kinds of evidence.</p>
        <ul>
          <li>
            <strong>Is this worth keeping in my life?</strong> Your own experience, the effort
            involved and the value of the change can guide that decision.
          </li>
          <li>
            <strong>Is this worth trying elsewhere?</strong> A pattern that recurs across comparable
            people and settings gives others a reason to investigate. It helps to know who
            struggled, who stopped and what else changed.
          </li>
          <li>
            <strong>Did the combination cause the improvement?</strong> A randomized study could
            compare the full tower with people’s usual routines. To study the parts, researchers
            could randomly assign people to try the book, the phone, both or neither. That would
            help them examine whether the two practices add anything to each other.
          </li>
        </ul>
        <p>
          The whole tower is a worthwhile subject of research in its own right. We can study it from
          the outset and investigate individual contributions when the answer would change a
          decision. For a low-cost evening routine, a personal trial may be enough. Decisions with
          serious consequences deserve stronger evidence and appropriate professional guidance.
        </p>
        <h2 id="experiments">Where we’re headed with voluntary A/B testing</h2>
        <p>
          Imagine you’ve chosen a goal of reading more often before bed. One day you might see an
          invitation like this.
        </p>
        <blockquote>
          <p>
            Two ProtoTowers have earned positive ratings from people working toward your goal. We’d
            like to find out which one helps more people read regularly. Would you like to take part
            in a four-week experiment?
          </p>
          <p>
            If you agree, we’ll randomly assign you one of the two towers. You’ll see only your
            assigned plan and can decide whether to try it.
          </p>
        </blockquote>
        <p>
          Before you agree to random assignment, we’d explain the time commitment, what each type of
          activity could involve, foreseeable risks, how we’d use your data and what we’d record if
          you declined the plan. You could ask questions or opt out at any point.
        </p>
        <p>After assignment, you might see this.</p>
        <blockquote>
          <p>
            <strong>Your tower</strong>
          </p>
          <p>Put a book on your pillow after dinner. Charge your phone in the kitchen overnight.</p>
          <p>
            <strong>Would you like to try this tower for four weeks?</strong>
          </p>
          <p>Yes, I’ll try it · No, thanks</p>
        </blockquote>
        <p>
          The other group would see only its own tower. Whenever possible, we’d keep the alternative
          out of view until the experiment ends. That way, you can judge whether your plan fits your
          life without wondering whether you’d prefer the other one or borrowing parts of it.
        </p>
        <h3>The first result comes before anyone starts</h3>
        <p>
          <strong>How many people say yes after seeing their tower?</strong> For each group, we’d
          report how many were assigned, how many saw the plan and how many accepted. If 50 people
          in each group saw their plan and 40 accepted one tower while 25 accepted the other, that’s
          80% versus 50%. We’d count explicit declines and unanswered invitations separately.
        </p>
        <p>
          That difference matters. A tower people are willing to try has a practical advantage. We
          still need to learn whether it helps them reach their goal.
        </p>
        <h3>Which tower helps more people read?</h3>
        <p>
          We’d set the outcome before the experiment begins. Both groups would track minutes read in
          the same way for four weeks. What share of each group reads for at least 20 minutes on 10
          or more of the final 14 nights?
        </p>
        <p>
          We’d compare people in the groups originally assigned, seeking follow-up only with
          permission, including from people who declined their plan. Comparing only those who said
          yes could leave us comparing very different kinds of readers. If too many outcomes are
          missing, we may be able to answer which tower more people accepted while leaving the
          question of effectiveness open.
        </p>
        <p>
          Random assignment gives eager readers, busy parents and people who already read most
          nights the same chance of landing in either group. Over many assignments, that helps
          balance differences we can measure and ones we might never think to ask about. A well-run
          comparison can give us evidence that assigning one tower instead of the other{" "}
          <strong>caused a difference</strong> in outcomes for people who volunteered.
        </p>
        <h3>What if someone switches plans?</h3>
        <p>
          Suppose a reader assigned to the phone routine needs the phone nearby after all. We’d want
          to know that. For the main comparison, we’d still count that reader in the original group
          and, with permission, ask how much they read. Moving everyone who struggled out of that
          group could make a difficult routine look unusually successful.
        </p>
        <p>
          That comparison answers a practical question. What happens when people are assigned each
          plan, including the difficulty of following it? How well each plan works when followed
          exactly is a separate question. And even a clear win for one tower wouldn’t tell us
          whether either tower beats the reader’s usual routine. We’d need a usual-routine
          comparison to find out.
        </p>
        <p>
          Honest participation matters, and people can be entirely honest while a study still
          misleads us. Readers might drop out more often in one group, remember their reading time
          differently or land in uneven groups by chance. We’d guard against repeated enrollment to
          get a preferred assignment, report missing results and changes of plan, and show the size
          of the difference and how uncertain it is.
        </p>
        <h3>What if a study uses a placebo?</h3>
        <p>
          In the reading example, you know what you’re doing. You simply haven’t seen the other
          plan. A placebo-controlled study can go a step further. You might know that a study
          includes an active ingredient and a matching placebo without knowing which one you
          received.
        </p>
        <p>
          That distinction matters because expectations can influence what people experience and
          report. In a future study involving a placebo, we’d explain its purpose, the chance of
          receiving it and the implications for care before anyone agreed. We’d use a study-specific
          invitation, appropriate independent ethics review and safety oversight. Participants would
          need a way to learn their assignment if care required it.
        </p>
        <h2>Which questions deserve a closer look?</h2>
        <p>
          Suppose the phone routine repeatedly helps readers on weeknights but falls apart on
          weekends. That’s a useful lead for a new study. Researchers could test whether a flexible
          weekend plan helps, repeat the comparison in a different population or investigate which
          parts of the routine matter most.
        </p>
        <p>
          Helping researchers choose <strong>which questions deserve a larger investment</strong>{" "}
          could be one of ProtoTower’s most useful contributions. A surprising failure can sharpen
          the next question just as much as a surprising success.
        </p>
        <h2>What we owe each other</h2>
        <p>
          Your experience has value even if you keep it private. Publishing a tower shares a plan.
          Contributing personal results to a group comparison should be a separate, voluntary
          choice. Our aim for shared learning is to report summaries that protect individuals, leave
          out private notes and withhold results when a group is too small to protect its members.
        </p>
        <p>
          We want people to feel as comfortable recording an abandoned plan as a successful one. A
          routine that looks promising but rarely survives a busy week teaches us something
          important about the routine.
        </p>
        <p>If you take one question away from this charter, make it this one.</p>
        <p>
          <strong>
            What combination helped you make a change you care about, under conditions you can live
            with?
          </strong>
        </p>
        <hr />
        <h2>Further reading</h2>
        <ul>
          <li>
            <a href="https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-08">
              Cochrane Handbook, Chapter 8, <em>Assessing risk of bias in a randomized trial</em>
            </a>{" "}
            explains the difference between assigning a plan and following it, and why missing
            outcomes matter.
          </li>
          <li>
            <a href="https://www.bmj.com/content/374/bmj.n2061">
              Skivington and colleagues,{" "}
              <em>A new framework for developing and evaluating complex interventions</em> (BMJ,
              2021)
            </a>{" "}
            explores how the parts of a program interact with one another and with their setting.
          </li>
          <li>
            <a href="https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-25">
              Cochrane Handbook, Chapter 25,{" "}
              <em>Assessing risk of bias in a non-randomized study</em>
            </a>{" "}
            explains why differences between groups and missing results can change the conclusions
            we draw.
          </li>
        </ul>
      </article>
      <SiteFooter />
    </main>
  );
}
