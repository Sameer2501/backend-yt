import express from "express";
import mongoose from "mongoose";
import connectDB from "./db/dbConfig.js";
import dotenv from "dotenv";
dotenv.config();
connectDB();