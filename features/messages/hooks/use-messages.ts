"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAction } from "@/hooks/use-action";
import { queryKeys } from "@/lib/query-keys";
import { messagesApi } from "../api/messages.api";
import type { MessageList } from "../schemas";
import type { ListQuery } from "@/lib/list";

export const useSendMessage = () => useMutation({ mutationFn: messagesApi.send });
export const useSubscribe = () =>
  useMutation({ mutationFn: messagesApi.subscribe, onSuccess: () => void toast.success("Thank you. You are on the list."), onError: (error) => void toast.error(error.message) });

export const useAdminMessages = (params: Partial<MessageList>) =>
  useQuery({ queryKey: [...queryKeys.adminMessages, params], queryFn: () => messagesApi.adminList(params), placeholderData: keepPreviousData });
export const useSubscribers = (params: Partial<ListQuery>) =>
  useQuery({ queryKey: [...queryKeys.adminSubscribers, params], queryFn: () => messagesApi.subscribers(params), placeholderData: keepPreviousData });
export const useDeleteMessage = () => useAction(messagesApi.remove, [queryKeys.adminMessages], "Message deleted");
export const useRemoveSubscriber = () => useAction(messagesApi.unsubscribe, [queryKeys.adminSubscribers], "Subscriber removed");
export const useSetMessageHandled = () => useAction(({ id, handled }: { id: string; handled: boolean }) => messagesApi.setHandled(id, handled), [queryKeys.adminMessages], "Message updated");
