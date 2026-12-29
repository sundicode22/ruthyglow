"use client";

import { useQuery } from "@tanstack/react-query";
import { useAction } from "@/hooks/use-action";
import { queryKeys } from "@/lib/query-keys";
import { settingsApi } from "../api/settings.api";

export const useSettings = () => useQuery({ queryKey: queryKeys.settings, queryFn: settingsApi.get });
export const useSaveSettings = () => useAction(settingsApi.save, [queryKeys.settings, queryKeys.bookingCalendar], "Settings saved");
export const useConnections = () => useQuery({ queryKey: queryKeys.connections, queryFn: settingsApi.connections });
