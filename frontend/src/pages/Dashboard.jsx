import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import apiClient from '../api/client';
import { unwrapApiResponse } from '../utils/api';
import useRealtimeEvents from '../hooks/useRealtimeEvents';

function Dashboard() {
    const [student, setStudent] = useState(null);
    const [recommendations, setRecommendations] = useState({ scholarships: [], courses: [] });
    const [aiSummary, setAiSummary] = useState('');
    const [analytics, setAnalytics] = useState([]);
    const [adminOverview, setAdminOverview] = useState({
        totalScholarships: 0,
        pendingApplications: 0,
        latestApplications: [],
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const fetchRecommendations = useCallback(async () => {
        const { data } = await apiClient.get('/recommendations/personalized', {
            params: { limit: 4 },
        });
        const payload = unwrapApiResponse(data);
        setRecommendations({
            scholarships: payload?.scholarships || [],
            courses: payload?.courses || [],
        });
    }, []);

    const fetchAiSummary = useCallback(async () => {
        const { data } = await apiClient.get('/recommendations/ai');
        const payload = unwrapApiResponse(data);
        setAiSummary(payload?.summary?.summary || payload?.summary || '');
    }, []);

    const fetchAnalytics = useCallback(async () => {
        const { data } = await apiClient.get('/applications/summary/by-scholarship');
        const payload = unwrapApiResponse(data);
        setAnalytics(Array.isArray(payload) ? payload : []);
    }, []);

    const fetchAdminOverview = useCallback(async () => {
        const [scholarshipsRes, pendingRes, analyticsRes] = await Promise.all([
            apiClient.get('/scholarships', { params: { includeInactive: true } }),
            apiClient.get('/applications', { params: { status: 'pending' } }),
            apiClient.get('/applications/summary/by-scholarship'),
        ]);

        const scholarshipsPayload = unwrapApiResponse(scholarshipsRes.data);
        const pendingPayload = unwrapApiResponse(pendingRes.data);
        const analyticsPayload = unwrapApiResponse(analyticsRes.data);

        setAdminOverview({
            totalScholarships: Array.isArray(scholarshipsPayload) ? scholarshipsPayload.length : 0,
            pendingApplications: Array.isArray(pendingPayload) ? pendingPayload.length : 0,
            latestApplications: Array.isArray(pendingPayload)
                ? pendingPayload.slice(0, 4)
                : [],
        });

        setAnalytics(Array.isArray(analyticsPayload) ? analyticsPayload : []);
    }, []);

    useEffect(() => {
        const storedStudent = localStorage.getItem('student');
        const token = localStorage.getItem('token');
        if (!storedStudent || !token) {
            navigate('/login');
            return;
        }

        const parsed = JSON.parse(storedStudent);
        setStudent(parsed);

        const loadDashboard = async () => {
            try {
                if (parsed.role === 'admin') {
                    await fetchAdminOverview();
                } else {
                    await Promise.all([
                        fetchRecommendations(),
                        fetchAiSummary(),
                        fetchAnalytics(),
                    ]);
                }
            } catch (err) {
                console.error(err);
                setError('Unable to load dashboard data right now.');
            } finally {
                setLoading(false);
            }
        };

        loadDashboard();
    }, [
        navigate,
        fetchAdminOverview,
        fetchRecommendations,
        fetchAiSummary,
        fetchAnalytics,
    ]);

    const realtimeSubscriptions = useMemo(() => {
        if (!student) {
            return [];
        }

        if (student.role === 'admin') {
            const refreshAdminData = () => {
                fetchAdminOverview();
            };

            return [
                { event: 'scholarship:created', handler: refreshAdminData },
                { event: 'scholarship:updated', handler: refreshAdminData },
                { event: 'scholarship:deleted', handler: refreshAdminData },
                { event: 'application:created', handler: refreshAdminData },
                { event: 'application:statusChanged', handler: refreshAdminData },
            ];
        }

        const studentId = student._id;
        const refreshStudentCatalog = () => {
            fetchRecommendations();
            fetchAnalytics();
        };
        const refreshStudentApplications = (payload = {}) => {
            if (payload.studentId === studentId) {
                fetchAnalytics();
            }
        };

        return [
            { event: 'scholarship:created', handler: refreshStudentCatalog },
            { event: 'scholarship:updated', handler: refreshStudentCatalog },
            { event: 'scholarship:deleted', handler: refreshStudentCatalog },
            { event: 'application:statusChanged', handler: refreshStudentApplications },
        ];
    }, [student, fetchAdminOverview, fetchRecommendations, fetchAnalytics]);

    useRealtimeEvents(realtimeSubscriptions);

    if (!student) {
        return <div style={{ padding: '40px', textAlign: 'center' }}>Loading...</div>;
    }

    const isAdmin = student.role === 'admin';

    return (
        <div className="page-shell">
            <section className="panel">
                {isAdmin ? (
                    <>
                        <h1>Admin Control Center</h1>
                        <p>Monitor scholarships, track review queues, and keep the platform healthy.</p>

                        <div className="feature-grid" style={{ marginTop: '18px' }}>
                            <article>
                                <p className="eyebrow" style={{ marginBottom: '4px' }}>Scholarships listed</p>
                                <strong style={{ fontSize: '2rem' }}>{adminOverview.totalScholarships}</strong>
                                <p style={{ marginTop: '4px', color: '#6b7280' }}>Visible + draft opportunities</p>
                            </article>
                            <article>
                                <p className="eyebrow" style={{ marginBottom: '4px' }}>Pending applications</p>
                                <strong style={{ fontSize: '2rem' }}>{adminOverview.pendingApplications}</strong>
                                <p style={{ marginTop: '4px', color: '#6b7280' }}>Awaiting review</p>
                            </article>
                        </div>

                        <div className="hero-actions" style={{ marginTop: '18px' }}>
                            <Link className="btn-primary" to="/admin">
                                Open Admin Workspace
                            </Link>
                            <Link className="btn-secondary" to="/scholarships">
                                View Public Catalog
                            </Link>
                        </div>
                    </>
                ) : (
                    <>
                        <h1>Welcome back, {student.name}</h1>
                        <p>Stay on top of your personalized scholarship journey.</p>

                        <div style={{ display: 'grid', gap: '12px', marginTop: '16px' }}>
                            <div><strong>CGPA:</strong> {student.profile?.cgpa ?? student.cgpa ?? 'N/A'}</div>
                            <div><strong>Major:</strong> {student.profile?.major || student.major || 'Not specified'}</div>
                            <div><strong>Skills:</strong> {(student.profile?.skills || []).join(', ') || 'Add skills via quiz'}</div>
                            <div><strong>Preferred Locations:</strong> {(student.profile?.preferredLocations || []).join(', ') || 'Not set'}</div>
                            <div><strong>Onboarding:</strong> {student.onboardingStatus || 'quiz-pending'}</div>
                        </div>

                        <div style={{ display: 'flex', gap: '12px', marginTop: '20px', flexWrap: 'wrap' }}>
                            <Link className="btn-primary" style={{ textDecoration: 'none', padding: '10px 20px', borderRadius: '8px' }} to="/scholarships">
                                Browse Scholarships
                            </Link>
                            <Link className="btn-secondary" style={{ textDecoration: 'none', padding: '10px 20px', borderRadius: '8px' }} to="/apply">
                                Apply Now
                            </Link>
                            <Link className="btn-secondary" style={{ textDecoration: 'none', padding: '10px 20px', borderRadius: '8px' }} to="/track">
                                Track Status
                            </Link>
                        </div>
                    </>
                )}

                {error && (
                    <div className="notice notice--error" style={{ marginTop: '16px' }}>
                        {error}
                    </div>
                )}
            </section>

            {isAdmin ? (
                <section className="panel">
                    <div className="section-heading">
                        <h2>Pending applications queue</h2>
                        <Link className="btn-secondary" to="/admin">
                            Manage all
                        </Link>
                    </div>
                    {loading && <p>Loading queue...</p>}
                    <div className="analytics-list">
                        {adminOverview.latestApplications.map((application) => (
                            <div key={application._id} className="analytics-item">
                                <div>
                                    <strong>{application.studentId?.name || 'Student'}</strong>
                                    <div style={{ fontSize: '12px', color: '#4b5563' }}>
                                        {application.scholarshipId?.title || 'Scholarship'}
                                    </div>
                                </div>
                                <span>{new Date(application.appliedAt || application.createdAt).toLocaleDateString()}</span>
                            </div>
                        ))}
                        {!loading && !adminOverview.latestApplications.length && (
                            <p>No pending applications right now.</p>
                        )}
                    </div>
                </section>
            ) : (
                <>
                    <section className="panel">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h2>Recommended Scholarships</h2>
                            {loading && <span>Loading...</span>}
                        </div>
                        <div className="recommendation-grid">
                            {recommendations.scholarships.map((item) => (
                                <div key={item._id} className="panel" style={{ padding: '16px' }}>
                                    <div className="chip chip--accent">Match {(item.matchScore * 100).toFixed(0)}%</div>
                                    <h3>{item.title}</h3>
                                    <p>{item.description?.slice(0, 110)}...</p>
                                    <p><strong>Provider:</strong> {item.provider}</p>
                                    <p><strong>Deadline:</strong> {item.deadline ? new Date(item.deadline).toLocaleDateString() : 'TBA'}</p>
                                    <p><strong>Min CGPA:</strong> {item.criteria?.minCGPA ?? 'N/A'}</p>
                                </div>
                            ))}
                            {!recommendations.scholarships.length && !loading && (
                                <p>No scholarships match your filters yet. Update your quiz to see more options.</p>
                            )}
                        </div>
                    </section>

                    <section className="panel">
                        <h2>Curated Courses</h2>
                        <div className="recommendation-grid">
                            {recommendations.courses.map((course) => (
                                <div key={course._id} className="panel" style={{ padding: '16px' }}>
                                    <h3>{course.title}</h3>
                                    <p>{course.provider}</p>
                                    <div>
                                        {(course.skillsRequired || []).slice(0, 3).map((skill) => (
                                            <span key={skill} className="chip">{skill}</span>
                                        ))}
                                    </div>
                                </div>
                            ))}
                            {!recommendations.courses.length && !loading && (
                                <p>Add more skills in your quiz to unlock course ideas.</p>
                            )}
                        </div>
                    </section>

                    <section className="panel">
                        <h2>AI Mentor Insight</h2>
                        <div className="ai-summary-box">{aiSummary || 'Generating insight...'}</div>
                    </section>
                </>
            )}

            <section className="panel">
                <div className="section-heading">
                    <h2>{isAdmin ? 'Platform application volume' : 'Applications per scholarship'}</h2>
                    {loading && <span>Loading...</span>}
                </div>
                <div className="analytics-list">
                    {analytics.map((item) => (
                        <div key={item.scholarshipId} className="analytics-item">
                            <div>
                                <strong>{item.title}</strong>
                                <div style={{ fontSize: '12px', color: '#4b5563' }}>
                                    Deadline: {item.deadline ? new Date(item.deadline).toLocaleDateString() : 'TBA'}
                                </div>
                            </div>
                            <span>{item.totalApplications} apps</span>
                        </div>
                    ))}
                    {!analytics.length && !loading && (
                        <p>{isAdmin ? 'No submissions yet.' : 'No applications yet. Start applying to see analytics.'}</p>
                    )}
                </div>
            </section>
        </div>
    );
}

export default Dashboard;