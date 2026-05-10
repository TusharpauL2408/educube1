import { z } from "zod";

export const RegisterSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(40)
    .regex(/^[a-zA-Z0-9_.-]+$/, "Username has invalid characters"),
  email: z.string().trim().toLowerCase().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  role: z.enum(["learner", "instructor"]).optional(),
});

export const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email"),
  password: z.string().min(1, "Password is required"),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;

// ----- Course payload -----

const ResourceSchema = z.object({
  title: z.string().min(1),
  type: z.enum(["pdf", "word", "excel", "bibtex", "link", "video"]),
  url: z.string().url("Resource URL must be a valid URL"),
  publicId: z.string().min(1),
  fileName: z.string().optional(),
  mimeType: z.string().optional(),
  estimatedTime: z.number().int().nonnegative().optional().default(0),
});

const LessonSchema = z.object({
  title: z.string().min(1),
  type: z.enum(["video", "quiz", "reading", "assignment"]),
  content: z.string().optional().default(""),
  resources: z.array(ResourceSchema).optional().default([]),
  estimatedTime: z.number().int().nonnegative().optional().default(0),
  completionCriteria: z.enum(["view", "quiz", "time"]),
  requiredScore: z.number().optional(),
  requiredTime: z.number().optional(),
});

const ModuleSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional().default(""),
  prerequisites: z.array(z.string()).optional().default([]),
  lessons: z.array(LessonSchema).default([]),
});

export const CreateCourseSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().min(1, "Description is required"),
  category: z.string().min(1, "Category is required"),
  difficulty: z.enum(["beginner", "intermediate", "advanced"], {
    errorMap: () => ({ message: "Difficulty must be beginner/intermediate/advanced" }),
  }),
  thumbnail: z
    .object({ url: z.string().url(), publicId: z.string().min(1) })
    .optional(),
  resources: z.array(ResourceSchema).default([]),
  modules: z.array(ModuleSchema).default([]),
  estimatedTotalTime: z.number().int().nonnegative().optional(),
  learningPath: z
    .array(
      z.object({
        moduleId: z.string(),
        requiredModules: z.array(z.string()).default([]),
      })
    )
    .optional()
    .default([]),
  isDraft: z.boolean().optional().default(false),
});

// ----- Progress payloads -----

export const CourseProgressSchema = z.object({
  moduleId: z.string().min(1, "moduleId is required"),
  lessonId: z.string().min(1, "lessonId is required"),
  progress: z.object({
    completed: z.boolean().optional(),
    timeSpent: z.number().int().nonnegative().optional(),
    quizScore: z.number().optional(),
  }),
});

export const EnrollmentProgressSchema = z.object({
  moduleId: z.string().min(1, "moduleId is required"),
  lessonId: z.string().min(1, "lessonId is required"),
  timeSpent: z.number().int().nonnegative().optional().default(0),
  completed: z.boolean().optional().default(false),
});

export const ResourceCompleteSchema = z.object({
  resourceId: z.string().min(1, "resourceId is required"),
  moduleId: z.string().nullish(),
  lessonId: z.string().nullish(),
  timeSpent: z.number().int().nonnegative().optional().default(0),
});

// ----- Resource upload metadata (multipart fields) -----

export const ResourceCreateSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  type: z.enum(["pdf", "word", "excel", "bibtex", "video", "link"]),
  courseId: z.string().min(1),
  estimatedTime: z.number().int().nonnegative().optional(),
});

export type CreateCourseInput = z.infer<typeof CreateCourseSchema>;
export type CourseProgressInput = z.infer<typeof CourseProgressSchema>;
export type EnrollmentProgressInput = z.infer<typeof EnrollmentProgressSchema>;
