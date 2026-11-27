export type JobListing = {
  id: string;
  slug: string;
  title: string;
  company: string;
  department: string;
  jobType: "full_time" | "part_time" | "contract" | "internship";
  workMode: "remote" | "onsite" | "hybrid";
  location: string;
  experienceLevel: string;
  status: "open" | "closed";
  summary: string;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
  createdAt: string;
  updatedAt: string;
};

export type JobApplicationSummary = {
  id: string;
  referenceNumber: string;
  status: string;
  createdAt: string;
  jobTitle: string;
  jobSlug: string;
  emailStatus?: string;
};

export type HrContact = {
  email: string;
  phone: string;
  phoneDisplay: string;
};
