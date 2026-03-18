import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';

const navLinks = [
    { to: '/scholarships', label: 'Scholarships', protected: false, hiddenForRoles: ['admin'] },
    { to: '/dashboard', label: 'Dashboard', protected: true },
    { to: '/track', label: 'Applications', protected: true, hiddenForRoles: ['admin'] },
    { to: '/admin', label: 'Admin', protected: true, roles: ['admin'] },
];

function Header() {
    const [student, setStudent] = useState(null);
    const navigate = useNavigate();
    const location = useLocation();

    const syncStudentFromStorage = () => {
        const storedStudent = localStorage.getItem('student');
        setStudent(storedStudent ? JSON.parse(storedStudent) : null);
    };

    useEffect(() => {
        syncStudentFromStorage();
        const handleStorageChange = () => syncStudentFromStorage();

        window.addEventListener('storage', handleStorageChange);
        window.addEventListener('student-auth-changed', handleStorageChange);

        return () => {
            window.removeEventListener('storage', handleStorageChange);
            window.removeEventListener('student-auth-changed', handleStorageChange);
        };
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('student');
        localStorage.removeItem('token');
        setStudent(null);
        window.dispatchEvent(new Event('student-auth-changed'));
        navigate('/');
    };

    return (
        <header className="site-header">
            <Link to="/" className="brand-mark">
                Student Scholarship Portal (SSP)
            </Link>

            <nav className="header-nav">
                {navLinks.map((link) => {
                    if (link.protected && !student) {
                        return null;
                    }
                    if (link.roles && (!student || !link.roles.includes(student.role))) {
                        return null;
                    }
                    if (link.hiddenForRoles && student && link.hiddenForRoles.includes(student.role)) {
                        return null;
                    }
                    const isActive = location.pathname.startsWith(link.to);
                    return (
                        <Link
                            key={link.to}
                            to={link.to}
                            className={`nav-link ${isActive ? 'nav-link--active' : ''}`}
                        >
                            {link.label}
                        </Link>
                    );
                })}
            </nav>

            <div className="header-actions">
                {student ? (
                    <>
                        <span className="chip">{student.name}</span>
                        <button className="btn-secondary" onClick={handleLogout}>
                            Logout
                        </button>
                    </>
                ) : (
                    <>
                        <Link className="btn-secondary" to="/login">
                            Login
                        </Link>
                        <Link className="btn-primary" to="/signup">
                            Sign Up
                        </Link>
                    </>
                )}
            </div>
        </header>
    );
}

export default Header;
