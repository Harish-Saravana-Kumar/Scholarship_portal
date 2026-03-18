import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import apiClient from '../api/client';
import { unwrapApiResponse } from '../utils/api';

function Apply() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const initialScholarship = searchParams.get('scholarshipId') || '';

    const [scholarships, setScholarships] = useState([]);
    const [selectedScholarshipId, setSelectedScholarshipId] = useState(initialScholarship);
    const [selectedScholarship, setSelectedScholarship] = useState(null);
    const [essay, setEssay] = useState('');
    const [documentsInput, setDocumentsInput] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [isAdminUser, setIsAdminUser] = useState(false);

    const loadScholarships = useCallback(async () => {
        try {
            const { data } = await apiClient.get('/scholarships');
            const payload = unwrapApiResponse(data);
            const list = Array.isArray(payload) ? payload : [];
            setScholarships(list);
            if (!initialScholarship && list.length) {
                setSelectedScholarshipId(list[0]._id);
            }
            setError('');
        } catch (err) {
            setError('Unable to load scholarships. Please try again later.');
        }
    }, [initialScholarship]);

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
        loadScholarships();
    }, [navigate, loadScholarships]);

    useEffect(() => {
        if (selectedScholarshipId) {
            apiClient
                .get(`/scholarships/${selectedScholarshipId}`)
                .then(({ data }) => unwrapApiResponse(data))
                .then((payload) => setSelectedScholarship(payload || null))
                .catch(() => setSelectedScholarship(null));
        } else {
            setSelectedScholarship(null);
        }
    }, [selectedScholarshipId]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!selectedScholarshipId) {
            setError('Select a scholarship to continue');
            return;
        }

        setSubmitting(true);
        setError('');
        setMessage('');

        try {
            const documents = documentsInput
                .split(',')
                .map((doc) => doc.trim())
                .filter(Boolean);

            await apiClient.post('/applications/apply', {
                scholarshipId: selectedScholarshipId,
                essay,
                documents,
            });

            setMessage('Application submitted successfully!');
            setEssay('');
            setDocumentsInput('');
        } catch (err) {
            const message = err.response?.data?.message || 'Could not submit application.';
            setError(message);
        } finally {
            setSubmitting(false);
        }
    };

    if (isAdminUser) {
        return null;
    }

    return (
        <div className="page-shell">
            <section className="panel">
                <h1>Submit Application</h1>
                <p>Attach your essay and supplemental documents. We will route it to the scholarship committee instantly.</p>

                {message && <div className="notice notice--success">{message}</div>}
                {error && <div className="notice notice--error">{error}</div>}

                <form className="form-grid" onSubmit={handleSubmit}>
                    <label>
                        Scholarship
                        <select
                            value={selectedScholarshipId}
                            onChange={(e) => setSelectedScholarshipId(e.target.value)}
                            required
                        >
                            <option value="" disabled>
                                Select scholarship
                            </option>
                            {scholarships.map((item) => (
                                <option key={item._id} value={item._id}>
                                    {item.title}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Essay
                        <textarea
                            rows={6}
                            value={essay}
                            onChange={(e) => setEssay(e.target.value)}
                            placeholder="Describe your goals, impact, and why you are a great fit."
                            required
                        />
                    </label>

                    <label>
                        Document links
                        <input
                            type="text"
                            value={documentsInput}
                            onChange={(e) => setDocumentsInput(e.target.value)}
                            placeholder="Comma separated links to resumes, portfolios, etc."
                        />
                    </label>

                    <button type="submit" className="btn-primary" disabled={submitting}>
                        {submitting ? 'Submitting...' : 'Submit Application'}
                    </button>
                </form>
            </section>

            {selectedScholarship && (
                <section className="panel">
                    <h2>{selectedScholarship.title}</h2>
                    <p>{selectedScholarship.description}</p>
                    <div className="chip-row">
                        <span className="chip">Provider: {selectedScholarship.provider || 'TBA'}</span>
                        <span className="chip">
                            Deadline: {selectedScholarship.deadline ? new Date(selectedScholarship.deadline).toLocaleDateString() : 'TBA'}
                        </span>
                    </div>
                    <div className="chip-row">
                        <span className="chip">Min CGPA: {selectedScholarship.criteria?.minCGPA ?? 'N/A'}</span>
                        <span className="chip">Amount: ${selectedScholarship.amount?.toLocaleString?.() || 'N/A'}</span>
                    </div>
                </section>
            )}
        </div>
    );
}

export default Apply;
