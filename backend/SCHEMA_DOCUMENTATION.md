# Scholarship Portal - Schema & API Documentation

## Database Schema

### 1. **User Model** (students + admins)
```
{
  name: String,
  email: String,
  password: String,
  role: "student" | "admin",
  onboardingStatus: "quiz-pending" | "quiz-complete",
  profile: {
    cgpa: Number,
    gender: String,
    qualification: String,
    major: String,
    incomeCategory: String,
    skills: [String],
    interests: [String],
    preferredLocations: [String],
    quizCompleted: Boolean,
    lastUpdatedAt: Date
  },
  notificationSettings: {
    emailAlerts: Boolean,
    newMatchAlerts: Boolean,
    deadlineReminderDays: Number
  },
  createdAt: Date,
  updatedAt: Date
}
```

### 2. **Scholarship Model**
```
{
  title: String,
  description: String,
  provider: String,
  amount: Number,
  currency: String,
  applicationUrl: String,
  deadline: Date,
  tags: [String],
  isActive: Boolean,
  criteria: {
    minCGPA: Number,
    majorRequired: [String],
    yearOfStudy: [String],
    qualifications: [String],
    categories: [String],
    genders: [String],
    skills: [String],
    incomeCategories: [String],
    preferredLocations: [String]
  },
  analytics: {
    totalApplications: Number,
    lastApplicationAt: Date
  },
  createdAt: Date,
  updatedAt: Date
}
```

### 3. **Course Model**
```
{
  title: String,
  provider: String,
  description: String,
  skillsRequired: [String],
  degreeLevel: "UG" | "PG" | "Diploma" | "Certification" | "Mixed",
  category: String,
  deliveryMode: "online" | "offline" | "hybrid",
  duration: String,
  language: String,
  tags: [String],
  createdBy: ObjectId(User)
}
```

### 4. **Application Model**
```
{
  studentId: ObjectId(User),
  scholarshipId: ObjectId(Scholarship),
  status: "pending" | "approved" | "rejected" | "under-review",
  appliedAt: Date,
  essay: String,
  documents: [String]
}
```

### 5. **Recommendation Snapshot**
```
{
  user: ObjectId(User),
  scholarships: [ObjectId(Scholarship)],
  courses: [ObjectId(Course)],
  metadata: {
    filtersApplied: Object,
    engineVersion: String,
    explanation: String
  },
  createdAt: Date
}
```

## API Endpoints

### Auth & Profile
- `POST /api/auth/register` – Create student + capture initial quiz payload
- `POST /api/auth/login` – Email/password login (returns JWT + profile)
- `GET /api/auth/me` – Fetch current authenticated user
- `GET /api/profile` – View profile & quiz answers
- `PUT /api/profile` – Incrementally update quiz answers/profile
- `PUT /api/profile/quiz` – Submit full smart quiz payload

### Scholarships & Courses
- `GET /api/scholarships?minCGPA=8&qualification=UG&skills=ai,python` – Filterable listing
- `GET /api/scholarships/:id` – Scholarship detail
- `POST /api/scholarships` – Admin create
- `PUT /api/scholarships/:id` – Admin update
- `DELETE /api/scholarships/:id` – Admin delete/retire
- `GET /api/courses?skills=data&degreeLevel=PG` – Filterable course catalog
- `POST/PUT/DELETE /api/courses/:id` – Admin maintenance

### Recommendation Engine
- `GET /api/recommendations/personalized?limit=6` – Rule-based matches (scholarships + courses)
- `GET /api/recommendations/ai` – AI mentor summary powered by OpenAI

### Applications & Analytics
- `POST /api/applications/apply` – Submit application (auto-updates scholarship analytics)
- `GET /api/applications/student/:studentId` – Student applications
- `GET /api/applications/:id` – Application detail/status
- `PUT /api/applications/:id/status` – Reviewer/admin status update
- `GET /api/applications/summary/by-scholarship` – Aggregated counts per scholarship (auth required)

## Frontend Pages
1. **Home** – Quick links to scholarships, tracker, chatbot entry
2. **Scholarships** – Manual filters (CGPA, degree, category, skills) + cards
3. **Dashboard** – Profile summary, personalized scholarships/courses, AI insight, analytics widget
4. **Apply** – Prefilled application form
5. **Track** – Application status check
6. **Login / Signup** – Auth + smart quiz onboarding

## Testing Recipes

### Register + Login
```
POST /api/auth/register
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass1!",
  "profile": {
    "cgpa": 8.4,
    "gender": "male",
    "qualification": "UG",
    "major": "Computer Science",
    "skills": ["ai", "python"],
    "preferredLocations": ["Canada"],
    "quizCompleted": true
  }
}

POST /api/auth/login
{
  "email": "john@example.com",
  "password": "SecurePass1!"
}
```

### Create Scholarship (Admin Token)
```
POST /api/scholarships
Authorization: Bearer <admin-token>
{
  "title": "AI Innovators Fund",
  "description": "Supports final-year AI students",
  "provider": "Tech Foundation",
  "amount": 5000,
  "deadline": "2026-05-31",
  "tags": ["ai", "research"],
  "criteria": {
    "minCGPA": 8,
    "majorRequired": ["Computer Science"],
    "qualifications": ["UG"],
    "skills": ["machine learning", "python"],
    "preferredLocations": ["Remote", "USA"]
  }
}
```

### Recommendation Flow
```
GET /api/recommendations/personalized?minCGPA=8&skills=python,ml
Authorization: Bearer <student-token>

GET /api/recommendations/ai
Authorization: Bearer <student-token>
```

### Analytics Snapshot
```
GET /api/applications/summary/by-scholarship
Authorization: Bearer <token>
```

## Tech Stack
- **Backend**: Node.js, Express, MongoDB (Mongoose), JWT, Helmet, CORS
- **Frontend**: React (Vite), React Router, Axios
- **Integrations**: OpenAI (AI insights), Nodemailer / SendGrid (email alerts planned)
