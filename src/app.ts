// import express, { type Express, type Request, type Response } from "express";
//
// const app: Express = express();
// const port = 3000;
//
// app.get("/", (req: Request, res: Response) => {
//   res.send("Hello World!");
// });
//
// app.listen(port, () => {
//   console.log(`Example app listening on port ${port}`);
// });

import { GoogleGenAI } from "@google/genai";

const apiKey = process.env["GEMINI_API_KEY"];
if (!apiKey) {
  throw new Error("GEMINI_API_KEY is not set (add it to .env)");
}

export const ai = new GoogleGenAI({ apiKey });
