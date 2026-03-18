import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import apiClient from '../api/client';
import { unwrapApiResponse } from '../utils/api';

function Signup(){
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        cgpa: '',
        major: '',
        qualification: 'UG',
        skills: '',
        preferredLocations: '',
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (formData.password.length < 6) {
            setError('Password must be at least 6 characters long.');
            return;
        }

        setLoading(true);
        try {
            const payload = {
                name: formData.name.trim(),
                email: formData.email.trim().toLowerCase(),
                password: formData.password,
                profile: {
                    cgpa: formData.cgpa ? Number(formData.cgpa) : undefined,
                    major: formData.major,
                    qualification: formData.qualification,
                    skills: formData.skills
                        ? formData.skills.split(',').map((skill) => skill.trim()).filter(Boolean)
                        : [],
                    preferredLocations: formData.preferredLocations
                        ? formData.preferredLocations.split(',').map((loc) => loc.trim()).filter(Boolean)
                        : [],
                },
            };

            const { data } = await apiClient.post('/auth/register', payload);
            const payloadData = unwrapApiResponse(data) || {};
            const { token, user } = payloadData;
            localStorage.setItem('token', token);
            localStorage.setItem('student', JSON.stringify(user));
            window.dispatchEvent(new Event('student-auth-changed'));
            navigate('/dashboard');
        } catch (err) {
            const message = err.response?.data?.message || 'Failed to create account';
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-shell">
            <section className="panel" style={{ maxWidth: '560px', margin: '0 auto' }}>
                <h1>Create your account</h1>
                <p>Answer a few quick questions so we can personalize your recommendations.</p>

                {error && <div className="notice notice--error">{error}</div>}

                <form className="form-grid" onSubmit={handleSubmit}>
                    <label>
                        Full name
                        <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />
                    </label>

                    <label>
                        Email
                        <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />
                    </label>

                    <label>
                        Password
                        <input
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            required
                            minLength={6}
                        />
                    </label>

                    <label>
                        CGPA (0-10)
                        <input
                            type="number"
                            step="0.01"
                            min="0"
                            max="10"
                            name="cgpa"
                            value={formData.cgpa}
                            onChange={handleChange}
                            placeholder="e.g. 8.3"
                        />
                    </label>

                    <label>
                        Major
                        <input
                            type="text"
                            name="major"
                            value={formData.major}
                            onChange={handleChange}
                            placeholder="Computer Science"
                        />
                    </label>

                    <label>
                        Qualification level
                        <select
                            name="qualification"
                            value={formData.qualification}
                            onChange={handleChange}
                        >
                            <option value="UG">Undergraduate</option>
                            <option value="PG">Postgraduate</option>
                            <option value="Diploma">Diploma</option>
                            <option value="Other">Other</option>
                        </select>
                    </label>

                    <label>
                        Key skills (comma separated)
                        <input
                            type="text"
                            name="skills"
                            value={formData.skills}
                            onChange={handleChange}
                            placeholder="Machine learning, leadership"
                        />
                    </label>

                    <label>
                        Preferred locations
                        <input
                            type="text"
                            name="preferredLocations"
                            value={formData.preferredLocations}
                            onChange={handleChange}
                            placeholder="Remote, Canada, Germany"
                        />
                    </label>

                    <button type="submit" className="btn-primary" disabled={loading}>
                        {loading ? 'Creating account...' : 'Create account'}
                    </button>
                </form>

                <p style={{ marginTop: '16px' }}>
                    Already have an account? <Link to="/login">Log in</Link>
                </p>
            </section>
        </div>
    );
}

export default Signup;