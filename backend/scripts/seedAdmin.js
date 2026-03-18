#!/usr/bin/env node
require("dotenv").config();
const connectDB = require("../config/db");
const User = require("../models/User");

const emailArg = process.argv[2];
const passwordArg = process.argv[3];

const DEFAULT_EMAIL = "admin@scholarhub.dev";
const DEFAULT_PASSWORD = "ChangeMe123!";

const seed = async () => {
  try {
    await connectDB();

    const email = (emailArg || DEFAULT_EMAIL).toLowerCase();
    const password = passwordArg || DEFAULT_PASSWORD;

    const existing = await User.findOne({ email });
    if (existing) {
      console.log(`Admin user already exists for ${email}`);
      process.exit(0);
    }

    await User.create({
      name: "Platform Admin",
      email,
      password,
      role: "admin",
      onboardingStatus: "quiz-complete",
      profile: {
        quizCompleted: true,
        lastUpdatedAt: new Date(),
      },
    });

    console.log(`Admin account created for ${email}. Please change the password after login.`);
    process.exit(0);
  } catch (error) {
    console.error("Failed to seed admin user", error);
    process.exit(1);
  }
};

seed();
