import mongoose from "mongoose";

// 1st step: You need to create a schema
// 2nd step: You would create a model based off of that schema

const noteSchema = new mongoose.Schema(
  {
    globalKeyId: {
      type: String,
      trim: true,
      default: null,
      index: true,
    },
    projectKeyId: {
      type: String,
      trim: true,
      default: null,
      index: true,
    },
    keyId: {
      type: String,
      trim: true,
      default: null,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    title: {
      type: String,
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      default: "Pendiente",
    },
    priority: {
      type: String,
      default: "Media",
    },
    value: {
      type: String,
      default: "Medio",
    },
    user: {
      type: String,
      default: "Sin asignar",
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      default: null,
    },
    labels: [
      {
        name: { type: String, required: true },
        color: { type: String, default: "#10B981" },
      },
    ],
    checklist: [
      {
        id: { type: String },
        title: { type: String, required: true },
        completed: { type: Boolean, default: false },
        assignee: { type: String, trim: true, default: "" },
        subtaskId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Subtask",
          default: null,
        },
        fileId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "File",
          default: null,
        },
        pageNumber: {
          type: Number,
          default: 1,
        },
        videoNoteId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "VideoNote",
          default: null,
        },
      },
    ],
    activities: [
      {
        id: { type: String },
        type: { type: String, default: "comment" }, // "comment" | "action"
        text: { type: String, required: true },
        user: { type: String, default: "Usuario" },
        createdAt: { type: Date, default: Date.now },
        parentId: { type: String, default: null },
        mentions: [{ type: String }],
        resolvedMentions: [{ type: String }],
        updatedAt: { type: Date },
      },
    ],
    taskDriveLink: {
      type: String,
      trim: true,
      default: "",
    },
    startDate: { type: Date, default: null },
    dueDate: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    size: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TaskSizeConfig",
      default: null,
    },
    timeSpent: {
      type: Number,
      default: 0, // En horas
    },
    archived: { type: Boolean, default: false },
    archivedByProject: { type: Boolean, default: false },
  },
  { timestamps: true } // createdAt, updatedAt
);

const Note = mongoose.model("Note", noteSchema);

export default Note;
