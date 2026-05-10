import axios, { AxiosError } from 'axios';

export type ResourceType = "pdf" | "word" | "excel" | "bibtex" | "link" | "video";

export type LessonType = "video" | "quiz" | "reading" | "assignment";

export type CourseResourcePayload = {
  title: string;
  type: ResourceType;
  url: string;
  publicId: string;
  fileName?: string;
  mimeType?: string;
  estimatedTime: number;
};

export type CourseModulePayload = {
  title: string;
  description: string;
  prerequisites: string[];
  lessons: Array<{
    title: string;
    type: LessonType;
    content: string;
    resources: CourseResourcePayload[];
    estimatedTime: number;
    completionCriteria: "view" | "quiz" | "time";
    requiredScore?: number;
    requiredTime?: number;
  }>;
};

export type CourseCreatePayload = {
  title: string;
  description: string;
  category: string;
  difficulty: string;
  thumbnail?: {
    url: string;
    publicId: string;
  };
  resources: CourseResourcePayload[];
  modules: CourseModulePayload[];
  estimatedTotalTime: number;
  learningPath: { moduleId: string; requiredModules: string[] }[];
  isDraft: boolean;
};

export type ProgressPayload = {
  moduleId: string;
  lessonId: string;
  timeSpent: number;
  completed: boolean;
};

export type ResourceCompletionPayload = {
  resourceId: string;
  timeSpent: number;
  moduleId?: string | null;
  lessonId?: string | null;
};

// Use the Next.js environment variable or a fallback URL.
// In this unified Next.js app the backend lives under "/api" route handlers,
// but consumers may still override it with NEXT_PUBLIC_BACKEND_API_URL.
export const API_URL =
  process.env.NEXT_PUBLIC_BACKEND_API_URL || "/api";


const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add a request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Don't override Content-Type for multipart/form-data
    if (config.headers['Content-Type'] === 'multipart/form-data') {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add a response interceptor.
//
// The redirect-on-401 behavior must NOT fire on the auth endpoints themselves
// (e.g. /auth/login returning 401 means "wrong password" — we want the page
// to display that message, not bounce the user back to /signin). It also
// shouldn't fire if there was no token to begin with — that would create a
// loop on the sign-in screen itself.
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    const hadToken = Boolean(
      typeof window !== "undefined" && localStorage.getItem("token")
    );
    const isAuthEndpoint = url.includes("/auth/login") || url.includes("/auth/register");

    if (status === 401 && hadToken && !isAuthEndpoint) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      if (
        typeof window !== "undefined" &&
        window.location.pathname !== "/signin"
      ) {
        window.location.href = "/signin";
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Extract a clean, user-facing error message from any error.
 *
 * Order of preference:
 *   1. The `message` field returned by our `apiHandler` wrapper
 *   2. Zod validation `details[]` joined as a readable list
 *   3. The axios fallback `error.message`
 *   4. `Error.message` for plain Errors
 *   5. A safe generic
 */
export function getErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (axios.isAxiosError(error)) {
    const data: any = error.response?.data;

    if (data) {
      if (Array.isArray(data.details) && data.details.length > 0) {
        const detail = data.details
          .map((d: any) => {
            if (d && typeof d === "object" && "message" in d) {
              return d.path ? `${d.path}: ${d.message}` : d.message;
            }
            return String(d);
          })
          .join("; ");
        if (data.message) return `${data.message}: ${detail}`;
        return detail;
      }
      if (typeof data.message === "string" && data.message.trim()) {
        return data.message;
      }
    }

    if (error.code === "ERR_NETWORK") {
      return "Network error — please check your connection and try again.";
    }
    if (error.code === "ECONNABORTED") {
      return "Request timed out — please try again.";
    }
    return error.message || fallback;
  }

  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

// Token validation function
export const validateToken = () => {
  const token = localStorage.getItem('token');
  if (!token) return false;

  try {
    const tokenData = JSON.parse(atob(token.split('.')[1]));
    const expirationTime = tokenData.exp * 1000; // Convert to milliseconds
    return Date.now() < expirationTime;
  } catch (error) {
    return false;
  }
};

// Upload image to server
export const uploadToCloudinary = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append('image', file);

  try {
    const response = await api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data.url;
  } catch (error) {
    console.error('Upload error:', error);
    throw error;
  }
};

export const courseService = {
  // Get all courses (different behavior for learners and instructors)
  getCourses: async () => {
    const response = await api.get('/courses');
    return response.data;
  },

  // Get a specific course by ID
  getCourseById: async (courseId: string) => {
    const response = await api.get(`/courses/${courseId}`);
    return response.data;
  },

  // Get user's enrolled courses
  getEnrolledCourses: async () => {
    const response = await api.get('/enrollments/dashboard');
    return response.data;
  },

  // Get course details with student progress (instructors only)
  getCourseProgress: async (courseId: string) => {
    const response = await api.get(`/courses/${courseId}/progress`);
    return response.data;
  },

  // Create a new course (instructors only)
  createCourse: async (courseData: CourseCreatePayload) => {
    const response = await api.post('/courses', courseData);
    return response.data;
  },

  // Delete a course (instructors only)
  deleteCourse: async (courseId: string) => {
    const response = await api.delete(`/courses/${courseId}`);
    return response.data;
  },

  // Enroll in a course (learners only)
  enrollInCourse: async (courseId: string) => {
    const response = await api.post(`/courses/${courseId}/enroll`);
    return response.data;
  },

  // Update course progress (learners only)
  updateProgress: async (courseId: string, progressData: ProgressPayload) => {
    const response = await api.put(`/courses/${courseId}/progress`, progressData);
    return response.data;
  }
};

export const enrollmentService = {
  // Enroll in a course
  enrollInCourse: async (courseId: string) => {
    const response = await api.post(`/enrollments/${courseId}/enroll`);
    return response.data;
  },

  // Get all enrollments for dashboard
  getEnrollments: async () => {
    const response = await api.get('/enrollments/dashboard');
    return response.data;
  },

  // Get enrollment status for a course
  getEnrollmentStatus: async (courseId: string) => {
    const response = await api.get(`/enrollments/${courseId}/status`);
    return response.data;
  },

  // Update lesson progress
  updateProgress: async (courseId: string, progressData: ProgressPayload) => {
    const response = await api.post(`/enrollments/${courseId}/progress`, progressData);
    return response.data;
  },

  // Mark resource as completed
  completeResource: async (courseId: string, resourceData: ResourceCompletionPayload) => {
    const response = await api.post(`/enrollments/${courseId}/resource-complete`, resourceData);
    return response.data;
  },

  // Mark entire course as completed
  completeCourse: async (courseId: string) => {
    const response = await api.post(`/enrollments/${courseId}/complete`);
    return response.data;
  }
};

export const authService = {
  login: async (credentials: { email: string; password: string }) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  register: async (userData: { 
    username: string; 
    email: string; 
    password: string; 
    role: string 
  }) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  }
};

export const uploadService = {
  uploadFile: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/uploads', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  downloadFile: async (fileId: string) => {
    const response = await api.get(`/uploads/file/${fileId}`, {
      responseType: 'blob'
    });
    return response.data;
  },

  deleteFile: async (publicId: string) => {
    const response = await api.delete(`/uploads/${publicId}`);
    return response.data;
  }
};

export default api;
