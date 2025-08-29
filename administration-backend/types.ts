import type { Model } from "mongoose";

export interface UserFields {
  username: string;
  password: string;
  token: string;
  role: string;
  first_name: string;
  last_name: string;
  gender: string;
  birthdate: Date;
}

export interface UserMethods {
  checkPassword(password: string): Promise<boolean>;
  generateToken(): void;
}

export type UserModel = Model<UserFields, {}, UserMethods>;
