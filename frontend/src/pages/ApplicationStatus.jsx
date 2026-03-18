import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { unwrapApiResponse } from '../utils/api';
import useRealtimeEvents from '../hooks/useRealtimeEvents';

const statusCopy = {
    pending: 'Pending review',
    'under-review': 'Under review',
    approved: 'Approved',
    rejected: 'Rejected',
};

function ApplicationStatus() {
    const navigate = useNavigate();
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [isAdminUser, setIsAdminUser] = useState(false);
    const [currentStudent, setCurrentStudent] = useState(null);

    const fetchApplications = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const { data } = await apiClient.get('/applications/student/me');
            const payload = unwrapApiResponse(data);
            setApplications(Array.isArray(payload) ? payload : []);
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to load applications');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const token = localStorage.getItem('token');
        const storedStudent = localStorage.getItem('student');
        const parsed = storedStudent ? JSON.parse(storedStudent) : null;

        if (!token) {
            navigate('/login');
            return;
        }

        if (parsed?.role === 'admin') {
            setIsAdminUser(true);
            navigate('/admin');
            return;
        }

        setIsAdminUser(false);
        setCurrentStudent(parsed);
        fetchApplications();
    }, [navigate, fetchApplications]);

    const realtimeSubscriptions = useMemo(() => {
        if (!currentStudent) {
            return [];
        }

        const studentId = currentStudent._id;

        const handleRelevantChange = (payload = {}) => {
            if (payload.studentId === studentId) {
                fetchApplications();
            }
        };

        return [
            { event: 'application:created', handler: handleRelevantChange },
            { event: 'application:statusChanged', handler: handleRelevantChange },
        ];
    }, [currentStudent, fetchApplications]);

    useRealtimeEvents(realtimeSubscriptions);

    if (isAdminUser) {
        return null;
    }

    return (
        <div className="page-shell">
            <section className="panel">
                <div className="section-heading">
                    <div>
                        <h1>Application Tracker</h1>
                        <p>Every submission, reviewer note, and decision in one place.</p>
                    </div>
                    <button className="btn-secondary" onClick={fetchApplications} disabled={loading}>
                        Refresh
                    </button>
                </div>

                {error && <div className="notice notice--error">{error}</div>}
                {loading && <p>Loading applications...</p>}

                {!loading && !applications.length && !error && (
                    <p>You have not submitted any applications yet.</p>
                )}

                <div className="status-grid">
                    {applications.map((application) => (
                        <article key={application._id} className="panel" style={{ padding: '18px' }}>
                            <div className="chip-row">
                                <span className={`status-pill status-${application.status}`}>
                                    {statusCopy[application.status] || application.status}
                                </span>
                                <span className="chip">
                                    Applied {new Date(application.appliedAt || application.createdAt).toLocaleDateString()}
                                </span>
                            </div>
                            <h3>{application.scholarshipId?.title || 'Scholarship'}</h3>
                            <p>{application.essay?.slice(0, 140)}...</p>
                            <div className="analytics-item" style={{ marginTop: '12px' }}>
                                <div>
                                    <strong>Provider</strong>
                                    <div>{application.scholarshipId?.provider || 'TBA'}</div>
                                </div>
                                <div>
                                    <strong>Deadline</strong>
                                    <div>
                                        {application.scholarshipId?.deadline
                                            ? new Date(application.scholarshipId.deadline).toLocaleDateString()
                                            : 'TBA'}
                                    </div>
                                </div>
                            </div>
                            {application.reviewerNotes && (
                                <div className="notice notice--info" style={{ marginTop: '12px' }}>
                                    Reviewer note: {application.reviewerNotes}
                                </div>
                            )}
                        </article>
                    ))}
                </div>
            </section>
        </div>
    );
}

export default ApplicationStatus;
