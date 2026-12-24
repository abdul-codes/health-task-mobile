import api from "@/lib/api";
import { Appointment, AppointmentStatus } from "@/lib/types";

export interface AppointmentListParams {
  patientId?: string;
  status?: AppointmentStatus;
  from?: string;
  to?: string;
  assignedToId?: string;
}

export interface CreateAppointmentPayload {
  patientId: string;
  title: string;
  reason?: string | null;
  notes?: string | null;
  scheduledAt: string;
  durationMinutes?: number;
  location?: string | null;
  assignedToId?: string | null;
}

export type UpdateAppointmentPayload = Partial<
  Omit<CreateAppointmentPayload, "patientId"> & { patientId: string; status: AppointmentStatus }
>;

export const fetchAppointments = async (
  params?: AppointmentListParams,
): Promise<Appointment[]> => {
  const { data } = await api.get<Appointment[]>("/appointments", { params });
  return data;
};

export const fetchAppointmentById = async (
  id: string,
): Promise<Appointment> => {
  const { data } = await api.get<Appointment>(`/appointments/${id}`);
  return data;
};

export const createAppointment = async (
  payload: CreateAppointmentPayload,
): Promise<Appointment> => {
  const { data } = await api.post<{ message: string; appointment: Appointment }>(
    "/appointments",
    payload,
  );
  return data.appointment;
};

export const updateAppointment = async (
  id: string,
  payload: UpdateAppointmentPayload,
): Promise<Appointment> => {
  const { data } = await api.put<{ message: string; appointment: Appointment }>(
    `/appointments/${id}`,
    payload,
  );
  return data.appointment;
};

export const updateAppointmentStatus = async (
  id: string,
  status: AppointmentStatus,
): Promise<Appointment> => {
  const { data } = await api.patch<{ message: string; appointment: Appointment }>(
    `/appointments/${id}/status`,
    { status },
  );
  return data.appointment;
};
