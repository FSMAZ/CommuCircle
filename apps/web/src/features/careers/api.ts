import { apiRequest } from "@/services/api/client";
import type {
  HrContact,
  JobApplicationSummary,
  JobListing,
} from "@/features/careers/types";

export async function listCareersJobs(): Promise<{ jobs: JobListing[] }> {
  return apiRequest("/v1/careers/jobs");
}

export async function getCareersJob(
  slug: string,
): Promise<{ job: JobListing }> {
  return apiRequest(`/v1/careers/jobs/${encodeURIComponent(slug)}`);
}

export async function getHrContact(): Promise<HrContact> {
  return apiRequest("/v1/careers/hr-contact");
}

export async function getMyJobApplication(
  slug: string,
): Promise<{ application: JobApplicationSummary | null }> {
  return apiRequest(
    `/v1/careers/jobs/${encodeURIComponent(slug)}/my-application`,
  );
}

export async function submitJobApplication(
  slug: string,
  form: FormData,
): Promise<{
  application: JobApplicationSummary;
  message: string;
}> {
  return apiRequest(`/v1/careers/jobs/${encodeURIComponent(slug)}/apply`, {
    method: "POST",
    body: form,
  });
}

export function jobTypeLabel(type: JobListing["jobType"]): string {
  switch (type) {
    case "full_time":
      return "Full-time";
    case "part_time":
      return "Part-time";
    case "contract":
      return "Contract";
    case "internship":
      return "Internship";
    default:
      return type;
  }
}

export function workModeLabel(mode: JobListing["workMode"]): string {
  switch (mode) {
    case "remote":
      return "Remote";
    case "onsite":
      return "On-site";
    case "hybrid":
      return "Hybrid";
    default:
      return mode;
  }
}

/** Pills for job cards — skips location when it duplicates work mode (e.g. Remote + Remote). */
export function jobMetaPills(job: JobListing): string[] {
  const pills = [jobTypeLabel(job.jobType), workModeLabel(job.workMode)];
  const location = job.location.trim();
  const mode = workModeLabel(job.workMode).toLowerCase();
  if (location && location.toLowerCase() !== mode) {
    pills.push(location);
  }
  if (job.experienceLevel.trim()) pills.push(job.experienceLevel);
  pills.push(job.status === "open" ? "Open" : "Closed");
  return pills;
}
