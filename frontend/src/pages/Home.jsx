import { Link } from "react-router-dom";

function Home(){
    const student = localStorage.getItem('student');
    const primaryCta = student ? '/dashboard' : '/signup';

    return (
        <div className="page-shell">
            <section className="hero">
                <div>
                    <p className="eyebrow">AI-enabled scholarship concierge</p>
                    <h1>Unlock funding opportunities tailored to your academic story.</h1>
                    <p>
                        Compare curated scholarships, get instant eligibility scoring, and let our mentor bot
                        summarize the best next steps for you.
                    </p>
                    <div className="hero-actions">
                        <Link className="btn-primary" to={primaryCta}>
                            {student ? 'View Dashboard' : 'Start Free'}
                        </Link>
                        <Link className="btn-secondary" to="/scholarships">
                            Browse Scholarships
                        </Link>
                    </div>
                </div>
                <div className="hero-card">
                    <div>
                        <p className="eyebrow">Live metrics</p>
                        <h3>3,200+ curated awards</h3>
                        <p>Updated weekly with provider analytics and recommendation accuracy tracking.</p>
                    </div>
                    <div className="hero-card__stats">
                        <div>
                            <strong>92%</strong>
                            <span>Match accuracy</span>
                        </div>
                        <div>
                            <strong>48 hrs</strong>
                            <span>Average review</span>
                        </div>
                    </div>
                </div>
            </section>

            <section className="panel">
                <h2>Everything you need to win scholarships</h2>
                <div className="feature-grid">
                    <article>
                        <h3>Personalized recommendations</h3>
                        <p>Our scoring engine blends CGPA, major, skills, and deadlines to surface the top matches.</p>
                    </article>
                    <article>
                        <h3>AI mentor summaries</h3>
                        <p>Receive concise guidance powered by GPT to understand why each opportunity matters.</p>
                    </article>
                    <article>
                        <h3>Application tracking</h3>
                        <p>Monitor statuses, reviewer notes, and analytics per scholarship in one unified timeline.</p>
                    </article>
                </div>
            </section>

            <section className="panel">
                <h2>How it works</h2>
                <div className="timeline">
                    <div>
                        <span className="chip chip--accent">1</span>
                        <div>
                            <strong>Create your profile</strong>
                            <p>Sign up, complete the quiz, and tell us about your goals.</p>
                        </div>
                    </div>
                    <div>
                        <span className="chip chip--accent">2</span>
                        <div>
                            <strong>Explore recommendations</strong>
                            <p>Filter with precision and let AI summarize the best fit.</p>
                        </div>
                    </div>
                    <div>
                        <span className="chip chip--accent">3</span>
                        <div>
                            <strong>Apply & track</strong>
                            <p>Submit applications with guided prompts and track outcomes in real time.</p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}

export default Home;