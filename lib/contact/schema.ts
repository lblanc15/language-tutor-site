import { z } from "zod";

export const contactFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.email("Please enter a valid email address"),
  inquiryTopic: z.string().trim().min(1, "Please select an inquiry topic").max(80),
  message: z.string().min(10, "Message must be at least 10 characters"),
  turnstileToken: z.string().trim().optional(),
});

export type ContactFormValues = z.infer<typeof contactFormSchema>;
