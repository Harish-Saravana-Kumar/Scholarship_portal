import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { unwrapApiResponse } from '../utils/api';

const createDefaultFilters = () => ({
    minCGPA: '',
    major: '',
    skills: '',
    locations: '',
    search: ''
});

const tokenize = (value = '') =>
    value
        .split(/[,\n|]/)
        .map((token) => token.trim().toLowerCase())
        .filter(Boolean);

const sanitizeFilters = (filters) => ({
    minCGPA: filters.minCGPA?.toString().trim() || '',
    major: filters.major?.trim() || '',
    skills: filters.skills?.trim() || '',
    locations: filters.locations?.trim() || '',
    search: filters.search?.trim() || '',
});

const matchesAny = (source = [], candidates = []) =>
    candidates.some((candidate) =>
        source.some((item) => item?.toString().toLowerCase().includes(candidate))
    );

function Scholarships() {
    const [scholarships, setScholarships] = useState([]);
    const [filters, setFilters] = useState(() => createDefaultFilters());
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [isAdminUser, setIsAdminUser] = useState(false);
    const navigate = useNavigate();

    const fetchScholarships = useCallback(async (activeFilters) => {
        setLoading(true);
        setError('');
        try {
            const params = sanitizeFilters(activeFilters);
            const trimmedParams = Object.fromEntries(
                Object.entries(params).filter(([, value]) => Boolean(value))
            );

            const { data } = await apiClient.get('/scholarships', {
                params: trimmedParams,
            });
            const payload = unwrapApiResponse(data);
            const serverList = Array.isArray(payload) ? payload : [];

            const filteredList = applyClientFilters(serverList, params);

            setScholarships(filteredList);
        } catch (err) {
            setError('Unable to fetch scholarships right now.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const storedStudent = localStorage.getItem('student');
        const parsed = storedStudent ? JSON.parse(storedStudent) : null;

        if (parsed?.role === 'admin') {
            setIsAdminUser(true);
            navigate('/admin');
            return;
        }

        setIsAdminUser(false);
        const freshFilters = createDefaultFilters();
        setFilters(freshFilters);
        fetchScholarships(freshFilters);
    }, [navigate, fetchScholarships]);

    const handleSubmit = (event) => {
        event.preventDefault();
        fetchScholarships(filters);
    };

    const handleReset = () => {
        const freshFilters = createDefaultFilters();
        setFilters(freshFilters);
        fetchScholarships(freshFilters);
    };

    const handleApply = (scholarshipId) => {
        navigate(`/apply?scholarshipId=${scholarshipId}`);
    };

    if (isAdminUser) {
        return null;
    }

    return (
        <div className="page-shell">
            <section className="panel">
                <h1>Scholarship Explorer</h1>
                <p>Use filters below to surface scholarships aligned with your profile quiz.</p>

                <form className="filters-bar" onSubmit={handleSubmit} style={{ marginTop: '16px' }}>
                    <input
                        type="number"
                        min="0"
                        max="10"
                        step="0.1"
                        placeholder="Max required CGPA"
                        value={filters.minCGPA}
                        onChange={(e) => setFilters({ ...filters, minCGPA: e.target.value })}
                    />
                    <input
                        type="text"
                        placeholder="Preferred majors (comma separated)"
                        value={filters.major}
                        onChange={(e) => setFilters({ ...filters, major: e.target.value })}
                    />
                    <input
                        type="text"
                        placeholder="Key skills"
                        value={filters.skills}
                        onChange={(e) => setFilters({ ...filters, skills: e.target.value })}
                    />
                    <input
                        type="text"
                        placeholder="Locations"
                        value={filters.locations}
                        onChange={(e) => setFilters({ ...filters, locations: e.target.value })}
                    />
                    <input
                        type="search"
                        placeholder="Search keyword"
                        value={filters.search}
                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                    />
                    <button type="submit" className="btn-primary">Apply Filters</button>
                    <button type="button" className="btn-secondary" onClick={handleReset}>Reset</button>
                </form>
            </section>

            <section className="panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2>Available Scholarships</h2>
                    {loading && <span>Loading...</span>}
                </div>
                {error && <p style={{ color: 'red' }}>{error}</p>}

                <div className="scholarship-grid" style={{ marginTop: '18px' }}>
                    {scholarships.map((scholarship) => (
                        <div key={scholarship._id} className="panel" style={{ padding: '18px' }}>
                            <div className="chip chip--accent">Deadline {scholarship.deadline ? new Date(scholarship.deadline).toLocaleDateString() : 'TBA'}</div>
                            <h3>{scholarship.title}</h3>
                            <p>{scholarship.description?.slice(0, 140)}...</p>
                            <p><strong>Provider:</strong> {scholarship.provider || 'Various partners'}</p>
                            <p><strong>Amount:</strong> ${scholarship.amount?.toLocaleString?.() || 'N/A'}</p>
                            <p><strong>Min CGPA:</strong> {scholarship.criteria?.minCGPA ?? 'N/A'}</p>
                            <div>
                                {(scholarship.criteria?.majorRequired || []).slice(0, 3).map((major) => (
                                    <span key={major} className="chip">{major}</span>
                                ))}
                            </div>
                            <button
                                className="btn-primary"
                                style={{ marginTop: '12px', width: '100%', padding: '10px', border: 'none', borderRadius: '10px' }}
                                onClick={() => handleApply(scholarship._id)}
                            >
                                Start Application
                            </button>
                        </div>
                    ))}
                </div>

                {!loading && !scholarships.length && !error && (
                    <p style={{ marginTop: '20px' }}>No scholarships found. Adjust filters or update your quiz to unlock more matches.</p>
                )}
            </section>
        </div>
    );
}

const applyClientFilters = (items, filters) => {
    const maxCgpa = parseFloat(filters.minCGPA);
    const majors = tokenize(filters.major);
    const skills = tokenize(filters.skills);
    const locations = tokenize(filters.locations);
    const searchTerm = filters.search?.toLowerCase?.() || '';

    return items.filter((item) => {
        if (!Number.isNaN(maxCgpa)) {
            const requiredCgpa = Number(item.criteria?.minCGPA ?? Number.POSITIVE_INFINITY);
            if (Number.isFinite(requiredCgpa) && requiredCgpa > maxCgpa) {
                return false;
            }
        }

        if (majors.length) {
            const availableMajors = item.criteria?.majorRequired || [];
            if (!matchesAny(availableMajors, majors)) {
                return false;
            }
        }

        if (skills.length) {
            const availableSkills = item.criteria?.skills || [];
            if (!matchesAny(availableSkills, skills)) {
                return false;
            }
        }

        if (locations.length) {
            const availableLocations = item.criteria?.preferredLocations || [];
            if (!matchesAny(availableLocations, locations)) {
                return false;
            }
        }

        if (searchTerm) {
            const haystack = `${item.title} ${item.description} ${item.provider}`.toLowerCase();
            if (!haystack.includes(searchTerm)) {
                return false;
            }
        }

        return true;
    });
};

export default Scholarships;
