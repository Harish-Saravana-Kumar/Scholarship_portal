import { useState, useEffect, useCallback, useMemo } from 'react';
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

const statusActions = ['under-review', 'approved', 'rejected'];

const createEmptyScholarship = () => ({
    title: '',
    description: '',
    amount: '',
    currency: 'USD',
    provider: '',
    applicationUrl: '',
    deadline: '',
    tags: '',
    minCGPA: '',
    majorRequired: '',
    skills: '',
    locations: '',
    isActive: true,
});

const parseListInput = (value = '') =>
    value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

const getDocumentLabel = (doc = '', index = 0) => {
    if (!doc) {
        return `Document ${index + 1}`;
    }
    try {
        const url = new URL(doc);
        const path = url.pathname.replace(/\/$/, '');
        if (path && path !== '/') {
            const segments = path.split('/').filter(Boolean);
            return segments[segments.length - 1];
        }
        return url.hostname.replace(/^www\./, '') || `Document ${index + 1}`;
    } catch (error) {
        return doc.length > 40 ? `${doc.slice(0, 37)}…` : doc;
    }
};

function AdminPanel() {
    const navigate = useNavigate();
    const [currentUser, setCurrentUser] = useState(null);
    const [scholarshipForm, setScholarshipForm] = useState(() => createEmptyScholarship());
    const [editingScholarshipId, setEditingScholarshipId] = useState('');
    const [scholarships, setScholarships] = useState([]);
    const [applications, setApplications] = useState([]);
    const [appFilter, setAppFilter] = useState('all');
    const [reviewNotes, setReviewNotes] = useState({});
    const [expandedEssays, setExpandedEssays] = useState({});
    const [feedback, setFeedback] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const stored = localStorage.getItem('student');
        const token = localStorage.getItem('token');
        if (!stored || !token) {
            navigate('/login');
            return;
        }
        const parsed = JSON.parse(stored);
        if (parsed.role !== 'admin') {
            navigate('/dashboard');
            return;
        }
        setCurrentUser(parsed);
    }, [navigate]);

    const fetchScholarships = useCallback(async () => {
        try {
            const { data } = await apiClient.get('/scholarships', {
                params: { includeInactive: true },
            });
            const payload = unwrapApiResponse(data);
            setScholarships(Array.isArray(payload) ? payload : []);
        } catch (err) {
            setError('Unable to load scholarships right now.');
        }
    }, []);

    const fetchApplications = useCallback(async (statusFilter = 'all') => {
        try {
            const params = {};
            if (statusFilter && statusFilter !== 'all') {
                params.status = statusFilter;
            }
            const { data } = await apiClient.get('/applications', { params });
            const payload = unwrapApiResponse(data);
            setApplications(Array.isArray(payload) ? payload : []);
        } catch (err) {
            setError('Unable to load applications right now.');
        }
    }, []);

    useEffect(() => {
        if (!currentUser) return;
        let isMounted = true;
        (async () => {
            setLoading(true);
            try {
                await Promise.all([fetchScholarships(), fetchApplications('all')]);
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        })();
        return () => {
            isMounted = false;
        };
    }, [currentUser, fetchScholarships, fetchApplications]);

    const realtimeSubscriptions = useMemo(
        () => [
            { event: 'scholarship:created', handler: fetchScholarships },
            { event: 'scholarship:updated', handler: fetchScholarships },
            { event: 'scholarship:deleted', handler: fetchScholarships },
            {
                event: 'application:created',
                handler: () => fetchApplications(appFilter),
            },
            {
                event: 'application:statusChanged',
                handler: () => fetchApplications(appFilter),
            },
        ],
        [fetchScholarships, fetchApplications, appFilter]
    );

    useRealtimeEvents(realtimeSubscriptions);

    const handleAppFilterChange = (event) => {
        const value = event.target.value;
        setAppFilter(value);
        fetchApplications(value);
    };

    const handleScholarshipInputChange = (event) => {
        const { name, value, type, checked } = event.target;
        setScholarshipForm((prev) => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }));
    };

    const resetForm = () => {
        setScholarshipForm(createEmptyScholarship());
        setEditingScholarshipId('');
    };

    const buildScholarshipPayload = () => ({
        title: scholarshipForm.title.trim(),
        description: scholarshipForm.description.trim(),
        amount: Number(scholarshipForm.amount) || 0,
        currency: scholarshipForm.currency || 'USD',
        provider: scholarshipForm.provider.trim(),
        applicationUrl: scholarshipForm.applicationUrl.trim() || undefined,
        deadline: scholarshipForm.deadline || null,
        tags: parseListInput(scholarshipForm.tags),
        isActive: Boolean(scholarshipForm.isActive),
        criteria: {
            minCGPA: Number(scholarshipForm.minCGPA) || 0,
            majorRequired: parseListInput(scholarshipForm.majorRequired),
            skills: parseListInput(scholarshipForm.skills),
            preferredLocations: parseListInput(scholarshipForm.locations),
        },
    });

    const handleScholarshipSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setFeedback('');

        try {
            const payload = buildScholarshipPayload();
            if (editingScholarshipId) {
                await apiClient.put(`/scholarships/${editingScholarshipId}`, payload);
                setFeedback('Scholarship updated successfully.');
            } else {
                await apiClient.post('/scholarships', payload);
                setFeedback('Scholarship created successfully.');
            }
            resetForm();
            fetchScholarships();
        } catch (err) {
            const message = err.response?.data?.message || 'Unable to save scholarship.';
            setError(message);
        }
    };

    const handleEditScholarship = (item) => {
        setEditingScholarshipId(item._id);
        setScholarshipForm({
            title: item.title || '',
            description: item.description || '',
            amount: item.amount?.toString() || '',
            currency: item.currency || 'USD',
            provider: item.provider || '',
            applicationUrl: item.applicationUrl || '',
            deadline: item.deadline ? new Date(item.deadline).toISOString().split('T')[0] : '',
            tags: (item.tags || []).join(', '),
            minCGPA: item.criteria?.minCGPA?.toString() || '',
            majorRequired: (item.criteria?.majorRequired || []).join(', '),
            skills: (item.criteria?.skills || []).join(', '),
            locations: (item.criteria?.preferredLocations || []).join(', '),
            isActive: Boolean(item.isActive),
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDeleteScholarship = async (scholarshipId) => {
        if (!window.confirm('Delete this scholarship? This cannot be undone.')) {
            return;
        }
        setError('');
        setFeedback('');
        try {
            await apiClient.delete(`/scholarships/${scholarshipId}`);
            setFeedback('Scholarship deleted successfully.');
            if (scholarshipId === editingScholarshipId) {
                resetForm();
            }
            fetchScholarships();
        } catch (err) {
            const message = err.response?.data?.message || 'Unable to delete scholarship.';
            setError(message);
        }
    };

    const handleApplicationDecision = async (applicationId, status) => {
        setError('');
        setFeedback('');
        try {
            await apiClient.put(`/applications/${applicationId}/status`, {
                status,
                reviewerNotes: reviewNotes[applicationId] || undefined,
            });
            setFeedback(`Application marked as ${statusCopy[status] || status}.`);
            setReviewNotes((prev) => ({
                ...prev,
                [applicationId]: '',
            }));
            setExpandedEssays((prev) => ({
                ...prev,
                [applicationId]: false,
            }));
            fetchApplications(appFilter);
        } catch (err) {
            const message = err.response?.data?.message || 'Unable to update application.';
            setError(message);
        }
    };

    const toggleEssayVisibility = (applicationId) => {
        setExpandedEssays((prev) => ({
            ...prev,
            [applicationId]: !prev[applicationId],
        }));
    };

    if (!currentUser) {
        return null;
    }

    return (
        <div className="page-shell">
            <section className="panel">
                <h1>Admin Workspace</h1>
                <p>Manage scholarships and review student applications.</p>
                {feedback && <div className="notice notice--success">{feedback}</div>}
                {error && <div className="notice notice--error">{error}</div>}
            </section>

            <section className="panel">
                <div className="section-heading">
                    <div>
                        <h2>{editingScholarshipId ? 'Edit Scholarship' : 'Add Scholarship'}</h2>
                        <p>Publish new opportunities or update existing listings.</p>
                    </div>
                    {editingScholarshipId && (
                        <button className="btn-secondary" type="button" onClick={resetForm}>
                            Cancel edit
                        </button>
                    )}
                </div>

                <form className="form-grid" onSubmit={handleScholarshipSubmit}>
                    <label>
                        Title
                        <input name="title" value={scholarshipForm.title} onChange={handleScholarshipInputChange} required />
                    </label>
                    <label>
                        Description
                        <textarea
                            name="description"
                            rows={4}
                            value={scholarshipForm.description}
                            onChange={handleScholarshipInputChange}
                            required
                        />
                    </label>
                    <label>
                        Provider
                        <input name="provider" value={scholarshipForm.provider} onChange={handleScholarshipInputChange} required />
                    </label>
                    <label>
                        Amount (numbers only)
                        <input name="amount" type="number" value={scholarshipForm.amount} onChange={handleScholarshipInputChange} min="0" />
                    </label>
                    <label>
                        Currency
                        <input name="currency" value={scholarshipForm.currency} onChange={handleScholarshipInputChange} />
                    </label>
                    <label>
                        Application URL
                        <input name="applicationUrl" value={scholarshipForm.applicationUrl} onChange={handleScholarshipInputChange} />
                    </label>
                    <label>
                        Deadline
                        <input name="deadline" type="date" value={scholarshipForm.deadline} onChange={handleScholarshipInputChange} />
                    </label>
                    <label>
                        Tags (comma separated)
                        <input name="tags" value={scholarshipForm.tags} onChange={handleScholarshipInputChange} />
                    </label>
                    <label>
                        Min CGPA
                        <input name="minCGPA" type="number" step="0.1" min="0" max="10" value={scholarshipForm.minCGPA} onChange={handleScholarshipInputChange} />
                    </label>
                    <label>
                        Majors (comma separated)
                        <input name="majorRequired" value={scholarshipForm.majorRequired} onChange={handleScholarshipInputChange} />
                    </label>
                    <label>
                        Skills (comma separated)
                        <input name="skills" value={scholarshipForm.skills} onChange={handleScholarshipInputChange} />
                    </label>
                    <label>
                        Preferred locations (comma separated)
                        <input name="locations" value={scholarshipForm.locations} onChange={handleScholarshipInputChange} />
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <input
                            type="checkbox"
                            name="isActive"
                            checked={scholarshipForm.isActive}
                            onChange={handleScholarshipInputChange}
                        />
                        Display to students
                    </label>
                    <button className="btn-primary" type="submit">
                        {editingScholarshipId ? 'Update scholarship' : 'Create scholarship'}
                    </button>
                </form>
            </section>

            <section className="panel">
                <div className="section-heading">
                    <h2>Scholarship Library</h2>
                    <span>{scholarships.length} items</span>
                </div>
                {loading && <p>Loading data...</p>}
                <div className="scholarship-grid" style={{ marginTop: '16px' }}>
                    {scholarships.map((item) => (
                        <article key={item._id} className="panel" style={{ padding: '18px' }}>
                            <div className="chip-row">
                                <span className={`chip ${item.isActive ? 'chip--accent' : ''}`}>
                                    {item.isActive ? 'Active' : 'Hidden'}
                                </span>
                                <span className="chip">Deadline: {item.deadline ? new Date(item.deadline).toLocaleDateString() : 'TBA'}</span>
                            </div>
                            <h3>{item.title}</h3>
                            <p>{item.description?.slice(0, 160)}...</p>
                            <p><strong>Provider:</strong> {item.provider}</p>
                            <p><strong>Amount:</strong> ${item.amount?.toLocaleString?.() || 'N/A'}</p>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
                                <button className="btn-secondary" type="button" onClick={() => handleEditScholarship(item)}>
                                    Edit
                                </button>
                                <button className="btn-secondary" type="button" onClick={() => handleDeleteScholarship(item._id)}>
                                    Delete
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
                {!loading && !scholarships.length && <p>No scholarships available. Add one above.</p>}
            </section>

            <section className="panel">
                <div className="section-heading">
                    <h2>Application Review</h2>
                    <select value={appFilter} onChange={handleAppFilterChange}>
                        <option value="all">All statuses</option>
                        <option value="pending">Pending</option>
                        <option value="under-review">Under review</option>
                        <option value="approved">Approved</option>
                        <option value="rejected">Rejected</option>
                    </select>
                </div>
                <div className="status-grid">
                    {applications.map((application) => {
                        const isEssayExpanded = Boolean(expandedEssays[application._id]);
                        const hasLongEssay = Boolean(application.essay && application.essay.length > 160);

                        return (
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
                                <p><strong>Applicant:</strong> {application.studentId?.name} ({application.studentId?.email})</p>
                                <p>
                                    {isEssayExpanded
                                        ? application.essay || 'No essay provided.'
                                        : `${application.essay?.slice(0, 160) || 'No essay provided.'}${hasLongEssay ? '…' : ''}`}
                                </p>
                                {Array.isArray(application.documents) && application.documents.length > 0 && (
                                    <div className="chip-row" style={{ marginTop: '8px' }}>
                                        {application.documents.map((doc, index) => (
                                            <a
                                                key={`${application._id}-doc-${index}`}
                                                href={doc}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="chip chip--accent"
                                                title={doc}
                                            >
                                                {getDocumentLabel(doc, index)}
                                            </a>
                                        ))}
                                    </div>
                                )}
                                {hasLongEssay && (
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        style={{ alignSelf: 'flex-start' }}
                                        onClick={() => toggleEssayVisibility(application._id)}
                                    >
                                        {isEssayExpanded ? 'Collapse essay' : 'Read full essay'}
                                    </button>
                                )}
                            <label style={{ display: 'flex', flexDirection: 'column', marginTop: '12px' }}>
                                Reviewer notes
                                <textarea
                                    rows={2}
                                    value={reviewNotes[application._id] || ''}
                                    onChange={(event) =>
                                        setReviewNotes((prev) => ({
                                            ...prev,
                                            [application._id]: event.target.value,
                                        }))
                                    }
                                />
                            </label>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
                                    {statusActions.map((status) => (
                                        <button
                                            key={status}
                                            type="button"
                                            className={`btn-${status === 'approved' ? 'primary' : 'secondary'}`}
                                            onClick={() => handleApplicationDecision(application._id, status)}
                                        >
                                            {status === 'approved'
                                                ? 'Approve'
                                                : status === 'rejected'
                                                ? 'Reject'
                                                : 'Move to review'}
                                        </button>
                                    ))}
                                </div>
                            </article>
                        );
                    })}
                </div>
                {!applications.length && !loading && <p>No applications match this filter.</p>}
            </section>
        </div>
    );
}

export default AdminPanel;
