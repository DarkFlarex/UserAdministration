import express from "express";
import mongoose from "mongoose";
import User from "../models/User";
import auth, { RequestWithUser } from "../middleware/auth";
import permit from "../middleware/permit";

const usersRouter = express.Router();

usersRouter.get("/", async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = {};

    const users = await User.find(filter);
    return res.send(users);
  } catch (error) {
    next(error);
  }
});

usersRouter.get("/:id", async (req, res, next) => {
  try {
    const users = await User.findById(req.params.id);

    if (users === null) {
      return res.status(404).send({ error: "User not found" });
    }

    return res.send(users);
  } catch (error) {
    next(error);
  }
});

usersRouter.post("/", auth, permit("admin"), async (req, res, next) => {
  try {
    const user = new User({
      username: req.body.username,
      password: req.body.password,
      first_name: req.body.first_name,
      last_name: req.body.last_name,
      gender: req.body.gender,
      birthdate: req.body.birthdate,
    });
    user.generateToken();

    await user.save();
    return res.send(user);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).send(error);
    }

    return next(error);
  }
});

usersRouter.put(
  "/:id",
  auth,
  permit("admin"),
  async (req: RequestWithUser, res, next) => {
    try {
      const id = req.params.id;

      if (!mongoose.isValidObjectId(id))
        return res.status(400).send({ error: "Invalid ID" });

      const user = await User.findById(id);
      if (!user) return res.status(404).send({ error: "User not found" });
      user.username = req.body.username;
      user.first_name = req.body.first_name;
      user.last_name = req.body.last_name;
      user.gender = req.body.gender;
      user.birthdate = new Date(req.body.birthdate);

      if (req.body.password && req.body.password.trim() !== "") {
        user.password = req.body.password;
      }

      await user.save();

      return res.status(200).send(user);
    } catch (error) {
      if (error instanceof mongoose.Error.ValidationError) {
        return res.status(400).send(error);
      }
      return next(error);
    }
  },
);

usersRouter.delete("/:id", auth, permit("admin"), async (req, res, next) => {
  try {
    const users = await User.findById(req.params.id);

    if (!users) {
      return res.status(404).send({ error: "users not found" });
    }
    await User.deleteOne({ _id: req.params.id });

    return res.send(users);
  } catch (error) {
    next(error);
  }
});

usersRouter.post("/sessions", async (req, res, next) => {
  try {
    if (!req.body.username || !req.body.password) {
      return res
        .status(400)
        .send({ error: "Username and password are required" });
    }
    const user = await User.findOne({ username: req.body.username });
    if (!user) {
      return res
        .status(400)
        .send({ error: "User not found or password is incorrect!" });
    }
    const isMatch = await user.checkPassword(req.body.password);
    if (!isMatch) {
      return res
        .status(400)
        .send({ error: "User not found or password is incorrect!" });
    }
    user.generateToken();
    await user.save();
    return res.status(200).send(user);
  } catch (error) {
    return next(error);
  }
});

usersRouter.delete("/sessions", async (req, res, next) => {
  try {
    const headerValue = req.get("Authorization");

    if (!headerValue) return res.status(204).send();

    const [_bearer, token] = headerValue.split(" ");

    if (!token) return res.status(204).send();

    const user = await User.findOne({ token });

    if (!user) return res.status(204).send();

    user.generateToken();
    await user.save();

    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

export default usersRouter;
