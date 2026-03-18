#!/usr/bin/env node
require("dotenv").config();
const connectDB = require("../config/db");
const Scholarship = require("../models/Scholarship");

const DAY_MS = 24 * 60 * 60 * 1000;

const baseConfigs = [
    {
        title: "STEM Excellence Fellowship",
        provider: "Global STEM Foundation",
        description:
            "Supports high-achieving STEM students pursuing research-heavy undergraduate and postgraduate tracks.",
        minCGPA: 8.2,
        majors: ["Computer Science", "Electrical Engineering", "Physics"],
        categories: ["STEM", "Research"],
        tags: ["STEM", "Innovation", "AI"],
        amount: 5000,
    },
    {
        title: "Women in Tech Catalyst",
        provider: "EquiTech Alliance",
        description:
            "Empowers women and non-binary technologists with mentorship, tuition assistance, and leadership coaching.",
        minCGPA: 7.5,
        majors: ["Software Engineering", "Information Systems", "Data Science"],
        categories: ["Diversity", "Technology"],
        tags: ["Diversity", "Leadership", "Cloud"],
        amount: 4500,
    },
    {
        title: "Green Planet Sustainability Award",
        provider: "EarthForward Coalition",
        description:
            "Funds environmental science students working on climate resilience, clean energy, and conservation projects.",
        minCGPA: 7.0,
        majors: ["Environmental Science", "Civil Engineering", "Chemistry"],
        categories: ["Environment", "Climate"],
        tags: ["Sustainability", "Climate", "Renewables"],
        amount: 4200,
    },
    {
        title: "Global Business Leadership Grant",
        provider: "Future Leaders Network",
        description:
            "Backs business and finance students who demonstrate entrepreneurial drive and social impact.",
        minCGPA: 7.8,
        majors: ["Business Administration", "Finance", "Economics"],
        categories: ["Business", "Leadership"],
        tags: ["MBA", "Entrepreneurship", "FinTech"],
        amount: 4800,
    },
    {
        title: "Healthcare Innovators Scholarship",
        provider: "WellnessWorks Institute",
        description:
            "Offers tuition and research stipends for healthcare professionals modernizing patient care.",
        minCGPA: 7.6,
        majors: ["Nursing", "Public Health", "Biotechnology"],
        categories: ["Healthcare"],
        tags: ["MedTech", "Telehealth", "Community"],
        amount: 5100,
    },
    {
        title: "Creative Arts Residency Grant",
        provider: "Aurora Arts Council",
        description:
            "Supports visual and performing arts students pushing the boundaries of storytelling and design.",
        minCGPA: 6.8,
        majors: ["Fine Arts", "Graphic Design", "Animation"],
        categories: ["Arts", "Media"],
        tags: ["Design", "Animation", "Performing Arts"],
        amount: 3900,
    },
    {
        title: "Rural Uplift Scholarship",
        provider: "Community Bridge Foundation",
        description:
            "Helps first-generation students from rural regions access quality higher education.",
        minCGPA: 6.5,
        majors: ["Agricultural Science", "Education", "Social Work"],
        categories: ["Access", "Community"],
        tags: ["FirstGen", "Rural", "Community"],
        amount: 3500,
    },
    {
        title: "Cybersecurity Guardians Fund",
        provider: "SecureNet Consortium",
        description:
            "Provides funding for students specializing in cybersecurity, threat intelligence, and governance.",
        minCGPA: 8.0,
        majors: ["Cybersecurity", "Information Assurance", "Computer Science"],
        categories: ["Technology", "Security"],
        tags: ["Cyber", "Zero Trust", "SOC"],
        amount: 5300,
    },
    {
        title: "AI for Good Impact Award",
        provider: "CivicAI Collective",
        description:
            "Rewards interdisciplinary projects harnessing AI for public good, ethics, and inclusion.",
        minCGPA: 8.4,
        majors: ["Data Science", "AI", "Public Policy"],
        categories: ["AI", "Civic"],
        tags: ["AI", "Ethics", "CivicTech"],
        amount: 6200,
    },
    {
        title: "Global Exchange Travel Grant",
        provider: "Atlas Scholars",
        description:
            "Covers travel and tuition gaps for students participating in semester-long study abroad programs.",
        minCGPA: 7.2,
        majors: ["International Relations", "Linguistics", "Journalism"],
        categories: ["Travel", "Culture"],
        tags: ["Exchange", "Culture", "Language"],
        amount: 3600,
    },
];

const yearBuckets = ["1st Year", "2nd Year", "3rd Year", "4th Year"];
const degreeLevels = ["UG", "PG", "Diploma"];
const genders = ["female", "male", "non-binary", "prefer-not-to-say"];
const skillsPool = [
    "Machine Learning",
    "Cloud",
    "Leadership",
    "Sustainability",
    "Research",
    "Public Speaking",
    "Data Visualization",
    "UX",
];
const locationsPool = [
    "Remote",
    "United States",
    "Canada",
    "Germany",
    "India",
    "Singapore",
    "Australia",
];

const generateScholarship = (config, index) => {
    const cycle = Math.floor(index / baseConfigs.length);
    const amountBoost = (index % 5) * 250;
    const deadlineOffset = 35 + index * 5;

    const pick = (list, count = 2) =>
        Array.from({ length: count }, (_, idx) => list[(index + idx) % list.length]).filter(
            (value, idx, self) => self.indexOf(value) === idx
        );

    return {
        title: `${config.title} ${2025 + cycle}`,
        description: config.description,
        amount: config.amount + amountBoost,
        currency: "USD",
        provider: config.provider,
        deadline: new Date(Date.now() + deadlineOffset * DAY_MS),
        tags: Array.from(new Set([...config.tags, ...pick(skillsPool, 1)])),
        criteria: {
            minCGPA: Number((config.minCGPA - 0.3 + (index % 3) * 0.1).toFixed(1)),
            majorRequired: config.majors,
            yearOfStudy: pick(yearBuckets),
            qualifications: pick(degreeLevels, 1),
            categories: config.categories,
            genders: pick(genders, 2),
            skills: pick(skillsPool, 3),
            preferredLocations: pick(locationsPool, 3),
        },
        analytics: {
            totalApplications: Math.floor(Math.random() * 80),
            lastApplicationAt: new Date(Date.now() - index * DAY_MS),
        },
        isActive: true,
    };
};

const buildDataset = () =>
    Array.from({ length: 50 }, (_, idx) => {
        const config = baseConfigs[idx % baseConfigs.length];
        return generateScholarship(config, idx);
    });

const seed = async () => {
    const fresh = process.argv.includes("--fresh");

    try {
        await connectDB();

        if (fresh) {
            await Scholarship.deleteMany({});
            console.log("Cleared existing scholarships");
        }

        const dataset = buildDataset();

        await Scholarship.insertMany(dataset, { ordered: false });
        console.log(`Inserted ${dataset.length} scholarships.`);
        process.exit(0);
    } catch (error) {
        console.error("Failed to seed scholarships", error);
        process.exit(1);
    }
};

seed();
