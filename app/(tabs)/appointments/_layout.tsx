import { Stack } from "expo-router";

export default function AppointmentStackLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen
        name="create"
        options={{ title: "Schedule Appointment", presentation: "modal" }}
      />
    </Stack>
  );
}
