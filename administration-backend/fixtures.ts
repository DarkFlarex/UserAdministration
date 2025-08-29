import mongoose from "mongoose";
import config from "./config";
import User from "./models/User";

const run = async () => {
  if (config.database) {
    await mongoose.connect(config.database);
  }
  const db = mongoose.connection;
  try {
    await db.dropCollection("users");
  } catch (err) {
    console.log("Skipping drop");
  }

  const admin = new User({
    username: "admin",
    password: "admin",
    role: "admin",
    first_name: "Admin",
    last_name: "Admin",
    birthdate: new Date("2001-01-01"),
  });
  admin.generateToken();
  await admin.save();

  const user = new User({
    username: "user",
    password: "user",
    role: "user",
    first_name: "User",
    last_name: "User",
    birthdate: new Date("2002-01-01"),
  });
  user.generateToken();
  await user.save();

  const additionalUsers = [
    {
      username: "john_doe",
      password: "1234",
      role: "user",
      first_name: "John",
      last_name: "Doe",
      birthdate: new Date("1995-03-15"),
    },
    {
      username: "jane_smith",
      password: "1234",
      role: "user",
      first_name: "Jane",
      last_name: "Smith",
      birthdate: new Date("1998-07-20"),
    },
    {
      username: "michael_b",
      password: "1234",
      role: "user",
      first_name: "Michael",
      last_name: "Brown",
      birthdate: new Date("1990-11-05"),
    },
    {
      username: "lisa_white",
      password: "1234",
      role: "user",
      first_name: "Lisa",
      last_name: "White",
      birthdate: new Date("2000-12-12"),
    },
    {
      username: "tom_green",
      password: "1234",
      role: "user",
      first_name: "Tom",
      last_name: "Green",
      birthdate: new Date("1997-05-25"),
    },
  ];

  for (const u of additionalUsers) {
    const newUser = new User(u);
    newUser.generateToken();
    await newUser.save();
  }

  await db.close();
  console.log("Database seeded successfully with 7 users.");
};

run().catch(console.error);
