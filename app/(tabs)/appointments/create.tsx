import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { Picker } from "@react-native-picker/picker";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/hooks/useAuth";
import api from "@/lib/api";
import { createAppointment } from "@/lib/api/appointments";

type PatientOption = { id: string; name: string; roomNumber: string | null };
type StaffOption = {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
};

const DURATIONS = [15, 30, 45, 60, 90];

const fetchPatients = async (): Promise<PatientOption[]> => {
  const { data } = await api.get("/patients/dropdown");
  return data ?? [];
};

const fetchUsers = async (): Promise<StaffOption[]> => {
  const { data } = await api.get("/users/dropdown");
  return data ?? [];
};

export default function CreateAppointmentScreen() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{
    patientId?: string;
    patientName?: string;
  }>();

  const [title, setTitle] = useState("");
  const [patientId, setPatientId] = useState(params.patientId ?? "");
  const [assignedToId, setAssignedToId] = useState("");
  const [reason, setReason] = useState("");
  const [location, setLocation] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [scheduledAt, setScheduledAt] = useState<Date>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(9, 0, 0, 0);
    return d;
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (params.patientId) setPatientId(params.patientId);
  }, [params.patientId]);

  const patientsQuery = useQuery({
    queryKey: ["patients", "dropdown"],
    queryFn: fetchPatients,
  });
  const usersQuery = useQuery({
    queryKey: ["users", "dropdown"],
    queryFn: fetchUsers,
  });

  const patients = patientsQuery.data ?? [];
  const clinicians = useMemo(
    () =>
      (usersQuery.data ?? []).filter((u) =>
        ["DOCTOR", "NURSE"].includes((u.role || "").toUpperCase()),
      ),
    [usersQuery.data],
  );

  const mutation = useMutation({
    mutationFn: () =>
      createAppointment({
        patientId,
        title: title.trim(),
        reason: reason.trim() || null,
        location: location.trim() || null,
        scheduledAt: scheduledAt.toISOString(),
        durationMinutes,
        assignedToId: assignedToId || null,
      }),
    onSuccess: (appointment) => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      queryClient.invalidateQueries({ queryKey: ["patient", patientId] });
      Alert.alert(
        "Appointment scheduled",
        `${appointment.title} for ${appointment.patient?.name ?? "patient"} on ${scheduledAt.toLocaleString()}`,
      );
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/appointments" as any);
      }
    },
    onError: (err: any) => {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Could not schedule the appointment.";
      Alert.alert("Scheduling failed", message);
    },
  });

  const onDateChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
      if (event.type === "dismissed") return;
    }
    if (selected) {
      setScheduledAt((prev) => {
        const next = new Date(prev);
        next.setFullYear(
          selected.getFullYear(),
          selected.getMonth(),
          selected.getDate(),
        );
        return next;
      });
    }
  };

  const onTimeChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === "android") {
      setShowTimePicker(false);
      if (event.type === "dismissed") return;
    }
    if (selected) {
      setScheduledAt((prev) => {
        const next = new Date(prev);
        next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
        return next;
      });
    }
  };

  const canCreate =
    user?.role === "ADMIN" ||
    user?.role === "DOCTOR" ||
    user?.role === "NURSE";

  const handleSubmit = () => {
    if (!patientId) {
      setFormError("Please choose a patient.");
      return;
    }
    if (title.trim().length < 3) {
      setFormError("Appointment title must be at least 3 characters.");
      return;
    }
    if (scheduledAt.getTime() <= Date.now()) {
      setFormError("Choose a date and time in the future.");
      return;
    }
    setFormError("");
    mutation.mutate();
  };

  if (!canCreate) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-gray-50 p-8">
        <Ionicons name="lock-closed-outline" size={54} color="#9CA3AF" />
        <Text className="mt-3 text-center text-lg font-semibold text-gray-700">
          Scheduling is for doctors, nurses and admins
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="mb-4 rounded-xl bg-white p-4 shadow-sm">
            <Text className="mb-1 text-sm font-semibold text-gray-700">
              Appointment title *
            </Text>
            <TextInput
              value={title}
              onChangeText={(value) => {
                setTitle(value);
                if (formError) setFormError("");
              }}
              placeholder="e.g. Follow-up consultation"
              className="rounded-lg border border-gray-300 px-3 py-2.5 text-base text-gray-900"
            />
          </View>

          <View className="mb-4 rounded-xl bg-white p-4 shadow-sm">
            <Text className="mb-1 text-sm font-semibold text-gray-700">
              Patient *
            </Text>
            {patientsQuery.isLoading ? (
              <View className="items-center py-3">
                <ActivityIndicator color="#3B82F6" />
              </View>
            ) : patientsQuery.isError ? (
              <View className="flex-row items-center justify-between py-2">
                <Text className="flex-1 text-sm text-red-600">
                  Could not load patients.
                </Text>
                <TouchableOpacity onPress={() => patientsQuery.refetch()}>
                  <Text className="font-semibold text-blue-600">Retry</Text>
                </TouchableOpacity>
              </View>
            ) : patients.length === 0 ? (
              <Text className="py-2 text-sm text-gray-500">
                No patients found. Add a patient first.
              </Text>
            ) : (
              <View className="overflow-hidden rounded-lg border border-gray-300">
                <Picker
                  selectedValue={patientId}
                  onValueChange={(value) => {
                    setPatientId(String(value));
                    if (formError) setFormError("");
                  }}
                >
                  <Picker.Item label="Select patient" value="" />
                  {patients.map((patient) => (
                    <Picker.Item
                      key={patient.id}
                      label={
                        patient.roomNumber
                          ? `${patient.name} - Room ${patient.roomNumber}`
                          : patient.name
                      }
                      value={patient.id}
                    />
                  ))}
                </Picker>
              </View>
            )}
          </View>

          <View className="mb-4 rounded-xl bg-white p-4 shadow-sm">
            <Text className="mb-1 text-sm font-semibold text-gray-700">
              Date and time *
            </Text>
            <View className="flex-row gap-2">
              <TouchableOpacity
                onPress={() => setShowDatePicker(true)}
                className="flex-1 flex-row items-center rounded-lg border border-gray-300 px-3 py-3"
              >
                <Ionicons name="calendar-outline" size={18} color="#374151" />
                <Text className="ml-2 text-base text-gray-900">
                  {scheduledAt.toLocaleDateString()}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowTimePicker(true)}
                className="flex-1 flex-row items-center rounded-lg border border-gray-300 px-3 py-3"
              >
                <Ionicons name="time-outline" size={18} color="#374151" />
                <Text className="ml-2 text-base text-gray-900">
                  {scheduledAt.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              </TouchableOpacity>
            </View>
            {showDatePicker && (
              <DateTimePicker
                value={scheduledAt}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                minimumDate={new Date()}
                onChange={onDateChange}
              />
            )}
            {showTimePicker && (
              <DateTimePicker
                value={scheduledAt}
                mode="time"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={onTimeChange}
              />
            )}
            {Platform.OS === "ios" && (showDatePicker || showTimePicker) && (
              <TouchableOpacity
                onPress={() => {
                  setShowDatePicker(false);
                  setShowTimePicker(false);
                }}
                className="mt-2 self-end"
              >
                <Text className="font-semibold text-blue-600">Done</Text>
              </TouchableOpacity>
            )}
          </View>

          <View className="mb-4 rounded-xl bg-white p-4 shadow-sm">
            <Text className="mb-1 text-sm font-semibold text-gray-700">
              Duration
            </Text>
            <View className="overflow-hidden rounded-lg border border-gray-300">
              <Picker
                selectedValue={durationMinutes}
                onValueChange={(value) =>
                  setDurationMinutes(Number(value) || 30)
                }
              >
                {DURATIONS.map((minutes) => (
                  <Picker.Item
                    key={minutes}
                    label={`${minutes} minutes`}
                    value={minutes}
                  />
                ))}
              </Picker>
            </View>
          </View>

          <View className="mb-4 rounded-xl bg-white p-4 shadow-sm">
            <Text className="mb-1 text-sm font-semibold text-gray-700">
              Assign clinician (optional)
            </Text>
            {usersQuery.isLoading ? (
              <View className="items-center py-3">
                <ActivityIndicator color="#3B82F6" />
              </View>
            ) : (
              <View className="overflow-hidden rounded-lg border border-gray-300">
                <Picker
                  selectedValue={assignedToId}
                  onValueChange={(value) => setAssignedToId(String(value))}
                >
                  <Picker.Item label="Unassigned" value="" />
                  {clinicians.map((clinician) => (
                    <Picker.Item
                      key={clinician.id}
                      label={`${clinician.firstName} ${clinician.lastName} (${clinician.role})`}
                      value={clinician.id}
                    />
                  ))}
                </Picker>
              </View>
            )}
          </View>

          <View className="mb-4 rounded-xl bg-white p-4 shadow-sm">
            <Text className="mb-1 text-sm font-semibold text-gray-700">
              Reason for visit (optional)
            </Text>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="Brief reason for the appointment"
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              className="min-h-[70px] rounded-lg border border-gray-300 px-3 py-2.5 text-base text-gray-900"
            />
            <Text className="mb-1 mt-3 text-sm font-semibold text-gray-700">
              Location (optional)
            </Text>
            <TextInput
              value={location}
              onChangeText={setLocation}
              placeholder="e.g. Outpatient clinic, Room 4"
              className="rounded-lg border border-gray-300 px-3 py-2.5 text-base text-gray-900"
            />
          </View>

          {formError ? (
            <View className="mb-3 flex-row items-center rounded-lg bg-red-50 p-3">
              <Ionicons name="alert-circle-outline" size={18} color="#DC2626" />
              <Text className="ml-2 flex-1 text-sm text-red-700">
                {formError}
              </Text>
            </View>
          ) : null}

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={mutation.isPending}
            className={`flex-row items-center justify-center rounded-xl py-3.5 ${
              mutation.isPending ? "bg-blue-400" : "bg-blue-600"
            }`}
          >
            {mutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="calendar-outline" size={20} color="#fff" />
                <Text className="ml-2 text-base font-semibold text-white">
                  Schedule Appointment
                </Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
