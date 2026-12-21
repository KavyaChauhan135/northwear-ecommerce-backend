import { body } from "express-validator";

const email = () =>
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .bail()
    .isEmail()
    .withMessage("Enter a valid email address")
    .toLowerCase();

export const registerRules = [
  body("firstName")
    .isString()
    .trim()
    .notEmpty()
    .withMessage("First name is required")
    .isLength({ max: 50 }),
  body("lastName")
    .isString()
    .trim()
    .notEmpty()
    .withMessage("Last name is required")
    .isLength({ max: 50 }),
  email(),
  body("password")
    .isString()
    .isLength({ min: 6, max: 128 })
    .withMessage("Password must be at least 6 characters"),
];

export const loginRules = [
  email(),
  body("password").isString().notEmpty().withMessage("Password is required"),
];
