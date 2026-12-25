/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowDownRightIcon, ArrowRightIcon, PlusIcon, SearchIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function FaqPage() {
  return (
    <>
      <section className="wrap questions pad">
        <div className="shelf">
          <h1>
            Questions
            {" "}
            <em>families ask.</em>
          </h1>
          <label className="find">
            <SearchIcon />
            <input type="search" id="search" aria-label="Search questions" placeholder="Search questions" />
          </label>
          <div className="terms" aria-label="Suggested searches">
            <button type="button" data-term="cost">cost</button>
            <button type="button" data-term="results">results</button>
            <button type="button" data-term="school">school</button>
            <button type="button" data-term="donation">donation</button>
          </div>
          <p className="no-results" role="status" hidden>
            No matching questions.
            {" "}
            <button type="button" data-term="">Show all questions</button>
          </p>
          <div className="anchors">
            <a href="#faq0" className="textlink">
              <span>Testing &amp; support</span>
              <ArrowDownRightIcon />
            </a>
            <a href="#faq1" className="textlink">
              <span>About CKSI</span>
              <ArrowDownRightIcon />
            </a>
            <a href="#faq2" className="textlink">
              <span>Volunteering &amp; giving</span>
              <ArrowDownRightIcon />
            </a>
          </div>
          <img className="print print-counselling" src="/cksi/counselling.svg" alt="" />
        </div>
        <div>
          <section id="faq0" className="topic">
            <h2>Testing &amp; support</h2>
            <div className="qa">
              <details open>
                <summary>Where can I get a genotype test?{" "}<PlusIcon /></summary>
                <div>
                  <p>
                    CKSI organises periodic testing days. Ask about upcoming outreach in your town or state and confirm arrangements before travelling.
                  </p>
                  <Link href="/programs/genotype-testing" className="textlink">
                    <span>Plan a test</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
              </details>
              <details>
                <summary>How much will it cost?{" "}<PlusIcon /></summary>
                <div>
                  <p>
                    Some previous testing events were free. Ask about the cost for the specific event you are interested in.
                  </p>
                  <Link href="/contact?topic=testing" className="textlink">
                    <span>Ask about costs</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
              </details>
              <details>
                <summary>Can someone help explain my results?{" "}<PlusIcon /></summary>
                <div>
                  <p>Ask about a counselling session. Keep medical records out of the general contact form.</p>
                  <Link href="/programs/genetic-counseling" className="textlink">
                    <span>Explore counselling</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
              </details>
              <details>
                <summary>How can my family get involved?{" "}<PlusIcon /></summary>
                <div>
                  <p>Ask about groups for parents and carers, community education or a session at your school.</p>
                  <Link href="/programs/family-support" className="textlink">
                    <span>Explore support</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
              </details>
            </div>
          </section>
          <section id="faq1" className="topic">
            <h2>About CKSI</h2>
            <div className="qa">
              <details open>
                <summary>What does CKSI do?{" "}<PlusIcon /></summary>
                <div>
                  <p>
                    Couples &amp; Kids Social Initiative brings sickle cell awareness, genotype testing and family support into communities in Nigeria.
                  </p>
                  <Link href="/work" className="textlink">
                    <span>Our work</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
              </details>
              <details>
                <summary>Where does CKSI work?{" "}<PlusIcon /></summary>
                <div>
                  <p>
                    We’ve held testing days in Iwaya and at the University of Lagos. Our Red Campus Tour has also visited Yaba, Igando and LASU. Ask CKSI for upcoming dates.
                  </p>
                  <Link href="/work/places" className="textlink">
                    <span>See past visits</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
              </details>
            </div>
          </section>
          <section id="faq2" className="topic">
            <h2>Volunteering &amp; giving</h2>
            <div className="qa">
              <details open>
                <summary>Do I need medical experience?{" "}<PlusIcon /></summary>
                <div>
                  <p>
                    You can help with welcome desks, event coordination and communications. Specialised roles may require relevant training.
                  </p>
                  <Link href="/volunteer" className="textlink">
                    <span>Find a role</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
              </details>
              <details>
                <summary>Can a school host a session?{" "}<PlusIcon /></summary>
                <div>
                  <p>
                    Tell us about your location, audience and proposed date so the team can discuss what is possible.
                  </p>
                  <Link href="/partnerships" className="textlink">
                    <span>Discuss a partnership</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
              </details>
              <details>
                <summary>Who can help with a donation?{" "}<PlusIcon /></summary>
                <div>
                  <p>
                    For a question about a contribution or receipt, choose donation support. Please leave card and bank details out of the message.
                  </p>
                  <Link href="/contact?topic=donation" className="textlink">
                    <span>Donation support</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
              </details>
            </div>
          </section>
        </div>
      </section>
      <section className="join">
        <div className="wrap">
          <h2>
            Have another
            {" "}
            <em>question?</em>
          </h2>
          <p>You can contact us about an event or ask about available support.</p>
          <div className="actions">
            <Link href="/contact" className="btn">
              <span>Contact the team</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>
      <PageEffects />
    </>
  );
}
