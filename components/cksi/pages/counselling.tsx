/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function CounsellingPage() {
  return (
    <>
      <section className="wash counselling">
        <div className="wrap guide">
          <div>
            <Link className="back" href="/programs"><ArrowLeftIcon />{" "}Testing &amp; support</Link>
            <div className="meta">Counselling</div>
            <h1>Make sense of your results.</h1>
            <p className="lead">
              If you’ve had a genotype test and still have questions, ask to speak with a counsellor. You can arrange a conversation without putting your results in a message.
            </p>
            <div className="actions">
              <Link href="/contact?topic=counselling" className="btn">
                <span>Ask about counselling</span>
                <ArrowRightIcon />
              </Link>
              <a href="#prompts" className="textlink">
                <span>Plan my questions</span>
                <ArrowDownIcon />
              </a>
            </div>
          </div>
          <img
            className="print print-counselling"
            src="/cksi/counselling.svg"
            alt="Two speech bubbles and a pencil on an open notebook"
          />
        </div>
      </section>
      {" "}
      <section className="wrap pad paper-list" id="prompts">
        <div>
          <h2>
            What would you
            {" "}
            <em>like to ask?</em>
          </h2>
          <p>Choose any questions you’d like to take to CKSI. You can edit them in the contact form.</p>
        </div>
        {" "}
        <div>
          <fieldset className="prompts">
            <legend className="sr-label">Questions about counselling</legend>
            <label>
              <input type="checkbox" value="0" />
              How do I arrange a private conversation?
            </label>
            <label>
              <input type="checkbox" value="1" />
              Can someone explain the letters on my result?
            </label>
            <label>
              <input type="checkbox" value="2" />
              Could my partner or a relative join me?
            </label>
            <label>
              <input type="checkbox" value="3" />
              Who can I speak to if I have more questions afterwards?
            </label>
          </fieldset>
          <div className="actions">
            <a href="/contact?topic=counselling" className="btn collect">
              <span>Open contact form</span>
              <ArrowRightIcon />
            </a>
            <span className="tally" aria-live="polite">No questions selected</span>
          </div>
        </div>
      </section>
      {" "}
      <section className="pad quiet steps">
        <div className="wrap duo">
          <h2>Talking with a counsellor</h2>
          <div>
            <div className="ruled">
              <div>
                <div>
                  <h3>What can I ask?</h3>
                  <p>
                    Start with the words or letters you want explained. Ask for time to talk through what they mean for you or your family.
                  </p>
                </div>
              </div>
              <div>
                <div>
                  <h3>What should I share?</h3>
                  <p>
                    Use the form to ask for a conversation. Save your test results and personal medical questions for a private discussion with a qualified professional.
                  </p>
                </div>
              </div>
              <div>
                <div>
                  <h3>Can I bring someone?</h3>
                  <p>
                    Let the team know if you would like a partner or family member to join. Ask what options are available near you.
                  </p>
                </div>
              </div>
            </div>
            <Link href="/about/faq" className="textlink">
              <span>More questions</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>
      {" "}
      <section className="wrap pad field-feature">
        <figure className="document ">
          <img
            className="photo archive a490"
            src="/cksi/medium-490.jpg"
            alt="A woman in a white head wrap turns towards the speaker."
            width="1639"
            height="2048"
            decoding="async"
            loading="eager"
          />
        </figure>
        <div>
          <div className="eyebrow">Iwaya &nbsp; / &nbsp; Community outreach</div>
          <h2>A conversation in Iwaya</h2>
          <p>
            In Iwaya, the team made time for questions before and after screening. Read how counsellors helped people decide what to do next.
          </p>
          <Link
            href="/blog/stories/screening-story"
            className="textlink"
          >
            <span>Read the account</span>
            <ArrowRightIcon />
          </Link>
        </div>
      </section>
      <PageEffects />
    </>
  );
}
