import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/hooks/useAuth";
import {
  fetchAppointments,
  updateAppointmentStatus,
} from "@/lib/api/appointments";
import { Appointment, AppointmentStatus } from "@/lib/types";

type FilterKey = "UPCOMING" | "ALL" | "COMPLETED" | "CANCELLED";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "UPCOMING", label: "Upcoming" },
  { key: "ALL", label: "All" },
  { key: "COMPLETED", label: "Completed" },
  { key: "CANCELLED", label: "Cancelled" },
];

const STATUS_STYLES: Record<AppointmentStatus, { bg: string; text: string }> = {
  [AppointmentStatus.SCHEDULED]: { bg: "bg-blue-100", text: "text-blue-800" },
  [AppointmentStatus.COMPLETED]: { bg: "bg-green-100", text: "text-green-800" },
  [AppointmentStatus.CANCELLED]: { bg: "bg-red-100", text: "text-red-700" },
  [AppointmentStatus.NO_SHOW]: { bg: "bg-yellow-100", text: "text-yellow-800" },
};

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

const canManageAppointments = (role?: string) =>
  role === "ADMIN" || role === "DOCTOR" || role === "NURSE";

export default function AppointmentsScreen() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<FilterKey>("UPCOMING");

  const {
    data: appointments,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery<Appointment[], Error>({
    queryKey: ["appointments", user?.id],
    queryFn: () => fetchAppointments(),
    enabled: !!user?.id,
  });

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: AppointmentStatus;
    }) => updateAppointmentStatus(id, status),
    onSuccess: (_appointment, variables) => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      queryClient.invalidateQueries({ queryKey: ["patient"] });
      Alert.alert(
        "Appointment updated",
        variables.status === AppointmentStatus.COMPLETED
          ? "Marked as completed."
          : variables.status === AppointmentStatus.CANCELLED
            ? "Appointment cancelled."
            : "Status updated.",
      );
    },
    onError: (err: any) => {
      Alert.alert(
        "Could not update appointment",
        err?.response?.data?.message || err?.message || "Please try again.",
      );
    },
  });

  const filteredAppointments = useMemo(() => {
    if (!appointments) return [];
    const sorted = [...appointments].sort(
      (a, b) =>
        new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
    );
    if (filter === "ALL") return sorted;
    if (filter === "UPCOMING") {
      return sorted.filter((a) => a.status === AppointmentStatus.SCHEDULED);
    }
    if (filter === "COMPLETED") {
      return sorted.filter((a) => a.status === AppointmentStatus.COMPLETED);
    }
    return sorted.filter(
      (a) =>
        a.status === AppointmentStatus.CANCELLED ||
        a.status === AppointmentStatus.NO_SHOW,
    );
  }, [appointments, filter]);

  const confirmStatusChange = (
    appointment: Appointment,
    status: AppointmentStatus,
  ) => {
    const isCancel = status === AppointmentStatus.CANCELLED;
    Alert.alert(
      isCancel ? "Cancel appointment?" : "Mark as completed?",
      `${appointment.title} for ${appointment.patient.name}`,
      [
        { text: "Keep", style: "cancel" },
        {
          text: isCancel ? "Cancel appointment" : "Mark completed",
          style: isCancel ? "destructive" : "default",
          onPress: () =>
            statusMutation.mutate({ id: appointment.id, status }),
        },
      ],
    );
  };

  const renderItem = ({ item }: { item: Appointment }) => {
    const statusStyle = STATUS_STYLES[item.status];
    const canManage = canManageAppointments(user?.role);
    const staffName = item.assignedTo
      ? `${item.assignedTo.firstName} ${item.assignedTo.lastName}`
      : null;

    return (
      <View className="mb-3 rounded-xl bg-white p-4 shadow-sm">
        <View className="flex-row items-start justify-between">
          <View className="flex-1 pr-2">
            <Text className="text-lg font-bold text-gray-900">
              {item.title}
            </Text>
            <Text className="mt-1 text-base text-gray-700">
              {item.patient.name}
              {item.patient.roomNumber
                ? ` · Room ${item.patient.roomNumber}`
                : ""}
            </Text>
          </View>
          <View className={`rounded-full px-3 py-1 ${statusStyle.bg}`}>
            <Text className={`text-xs font-bold ${statusStyle.text}`}>
              {item.status.replace("_", " ")}
            </Text>
          </View>
        </View>

        <View className="mt-3 flex-row items-center">
          <Ionicons name="calendar-outline" size={16} color="#374151" />
          <Text className="ml-2 flex-1 text-sm font-medium text-gray-700">
            {formatDateTime(item.scheduledAt)} · {item.durationMinutes} min
          </Text>
        </View>

        {staffName && (
          <View className="mt-2 flex-row items-center">
            <Ionicons name="person-outline" size={16} color="#6B7280" />
            <Text className="ml-2 text-sm text-gray-600">
              Clinician: {staffName}
            </Text>
          </View>
        )}

        {item.location ? (
          <View className="mt-2 flex-row items-center">
            <Ionicons name="location-outline" size={16} color="#6B7280" />
            <Text className="ml-2 text-sm text-gray-600">{item.location}</Text>
          </View>
        ) : null}

        {item.reason ? (
          <Text className="mt-2 text-sm text-gray-600">{item.reason}</Text>
        ) : null}

        {canManage && item.status === AppointmentStatus.SCHEDULED && (
          <View className="mt-4 flex-row gap-2">
            <TouchableOpacity
              onPress={() =>
                confirmStatusChange(item, AppointmentStatus.COMPLETED)
              }
              disabled={statusMutation.isPending}
              className="flex-1 flex-row items-center justify-center rounded-lg bg-green-600 px-3 py-2.5"
            >
              <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
              <Text className="ml-1.5 text-sm font-semibold text-white">
                Complete
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() =>
                confirmStatusChange(item, AppointmentStatus.CANCELLED)
              }
              disabled={statusMutation.isPending}
              className="flex-1 flex-row items-center justify-center rounded-lg border border-red-500 bg-white px-3 py-2.5"
            >
              <Ionicons name="close-circle-outline" size={18} color="#DC2626" />
              <Text className="ml-1.5 text-sm font-semibold text-red-600">
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  const renderEmpty = () => {
    if (isLoading) {
      return (
        <View className="flex-1 items-center justify-center py-16">
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text className="mt-3 text-gray-600">Loading appointments...</Text>
        </View>
      );
    }
    if (isError) {
      return (
        <View className="flex-1 items-center justify-center p-8">
          <Ionicons name="cloud-offline-outline" size={54} color="#EF4444" />
          <Text className="mt-3 text-center text-base font-semibold text-red-600">
            Could not load appointments
          </Text>
          <Text className="mt-1 text-center text-gray-500">{error?.message}</Text>
          <TouchableOpacity
            onPress={() => refetch()}
            className="mt-5 rounded-lg bg-blue-600 px-5 py-2"
          >
            <Text className="font-semibold text-white">Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return (
      <View className="flex-1 items-center justify-center p-8">
        <Ionicons name="calendar-clear-outline" size={54} color="#9CA3AF" />
        <Text className="mt-3 text-lg font-semibold text-gray-700">
          No appointments here
        </Text>
        <Text className="mt-1 text-center text-gray-500">
          Tap the + button to schedule a patient appointment.
        </Text>
      </View>
    );
  };

  const canManage = canManageAppointments(user?.role);

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="flex-row items-center justify-between px-4 pb-2 pt-4">
        <Text className="text-3xl font-bold text-gray-900">Appointments</Text>
      </View>

      <View className="flex-row px-4 pb-3">
        {FILTERS.map((item) => {
          const active = filter === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              onPress={() => setFilter(item.key)}
              className={`mr-2 rounded-full px-3 py-1.5 ${
                active ? "bg-blue-600" : "bg-white border border-gray-200"
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  active ? "text-white" : "text-gray-600"
                }`}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={filteredAppointments}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 110 }}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => refetch()}
            tintColor="#3B82F6"
          />
        }
      />

      {canManage && (
        <Link href={"/appointments/create" as any} asChild>
          <TouchableOpacity className="absolute bottom-6 right-6 h-16 w-16 items-center justify-center rounded-full bg-blue-600 shadow-lg">
            <Ionicons name="add" size={32} color="white" />
          </TouchableOpacity>
        </Link>
      )}
    </SafeAreaView>
  );
}
