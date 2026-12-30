import type { ChannelDetails } from "../channel/fetchChannelDetails";
import {
  validateChannelAddition,
  type Channel,
} from "../storage/channels";
import { formatCount } from "../utils/formatCount";

export type AddChannelStatus = "added" | "duplicate" | "limit";

export type AddChannelResult = {
  status: AddChannelStatus;
  channels: Channel[];
  message?: string;
};

export function normalizeChannelHandle(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
}

export function formatChannelSubscribers(subscribers: string) {
  const value = String(subscribers ?? "").trim();
  return value ? `${formatCount(value)} Subscribers` : "";
}

export function channelFromDetails(details: ChannelDetails): Channel {
  return {
    // YouTube channel IDs are strings; the existing stored model types them as
    // numbers, and existing saved channels already hold the string value.
    id: details.id as unknown as number,
    name: details.name,
    handle: normalizeChannelHandle(details.handle),
    subscribers: formatChannelSubscribers(details.subscribers),
    image: details.image,
    uploadsPlaylistId: details.uploadsPlaylistId,
  };
}

function isSameChannel(left: Channel, right: Channel) {
  if (String(left.id) === String(right.id)) return true;
  const leftHandle = normalizeChannelHandle(left.handle).toLowerCase();
  const rightHandle = normalizeChannelHandle(right.handle).toLowerCase();
  return leftHandle.length > 0 && leftHandle === rightHandle;
}

export function addChannelToList(
  channels: readonly Channel[],
  channel: Channel,
  maximumChannels: number,
): AddChannelResult {
  if (channels.some((existing) => isSameChannel(existing, channel))) {
    return { status: "duplicate", channels: [...channels] };
  }

  const limitError = validateChannelAddition(
    channels.length,
    maximumChannels,
  );
  if (limitError) {
    return { status: "limit", channels: [...channels], message: limitError };
  }

  return { status: "added", channels: [...channels, channel] };
}

export function removeChannelFromList(
  channels: readonly Channel[],
  channelId: Channel["id"] | string,
): Channel[] {
  return channels.filter(
    (channel) => String(channel.id) !== String(channelId),
  );
}

export type ChannelMembershipAction = {
  label: "Add channel" | "Remove channel";
  disabled: boolean;
  helper: string;
};

export function channelMembershipAction(
  isAdded: boolean,
  channelCount: number,
  maximumChannels: number,
): ChannelMembershipAction {
  if (isAdded) {
    return { label: "Remove channel", disabled: false, helper: "" };
  }
  if (channelCount >= maximumChannels) {
    return {
      label: "Add channel",
      disabled: true,
      helper: "Channel limit reached",
    };
  }
  return { label: "Add channel", disabled: false, helper: "" };
}
