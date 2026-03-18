import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import apiClient from '../api/client';
import { unwrapApiResponse } from '../utils/api';

function Login(){
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const { data } = await apiClient.post('/auth/login', {
                email: formData.email.trim().toLowerCase(),
                password: formData.password
            });

            const payload = unwrapApiResponse(data) || {};
            const { user, token } = payload;

            localStorage.setItem('student', JSON.stringify(user));
            localStorage.setItem('token', token);
            window.dispatchEvent(new Event('student-auth-changed'));
            navigate('/dashboard');
        } catch (err) {
            const message = err.response?.data?.message || err.message || 'Login failed';
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-shell">
            <section className="panel" style={{ maxWidth: '440px', margin: '0 auto' }}>
                <h1>Welcome back</h1>
                <p>Sign in to access personalized recommendations and your application hub.</p>

                {error && <div className="notice notice--error">{error}</div>}

                <form className="form-grid" onSubmit={handleSubmit}>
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
                        />
                    </label>

                    <button 
                        type="submit" 
                        disabled={loading}
                        className="btn-primary"
                    >
                        {loading ? 'Signing in...' : 'Sign In'}
                    </button>
                </form>

                <p style={{ marginTop: '16px' }}>
                    Don't have an account? <Link to="/signup">Create one</Link>
                </p>
            </section>
        </div>
    );
}

export default Login;