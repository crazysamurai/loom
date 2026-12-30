import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { fetchChannelDetails, type ChannelDetails } from "../channel/fetchChannelDetails";
import { useSettings } from "../settings/context";
import {
  loadChannels,
  saveChannels,
  validateChannelAddition,
  type Channel,
} from "../storage/channels";
import {
  addChannelToList,
  channelFromDetails,
  normalizeChannelHandle,
  removeChannelFromList,
  type AddChannelResult,
} from "./channelList";

type ChannelsValue = {
  channels: Channel[];
  loaded: boolean;
  addChannelByHandle(handle: string): Promise<AddChannelResult>;
  addChannelFromDetails(details: ChannelDetails): Promise<AddChannelResult>;
  removeChannel(channelId: Channel["id"] | string): Promise<void>;
};

const ChannelsContext = createContext<ChannelsValue | null>(null);

export function ChannelsProvider({ children }: { children: ReactNode }) {
  const { preferences } = useSettings();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loaded, setLoaded] = useState(false);
  const channelsRef = useRef<Channel[]>([]);
  const preferencesRef = useRef(preferences);
  preferencesRef.current = preferences;
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const loadPromiseRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    const load = loadChannels()
      .then((savedChannels) => {
        if (!active) return;
        channelsRef.current = savedChannels;
        setChannels(savedChannels);
      })
      .catch((error) => {
        console.log(error);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    loadPromiseRef.current = load;
    return () => {
      active = false;
    };
  }, []);

  const enqueue = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = queueRef.current.then(task, task);
    queueRef.current = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }, []);

  const addChannelFromDetails = useCallback(
    (details: ChannelDetails) =>
      enqueue(async () => {
        await loadPromiseRef.current;
        const result = addChannelToList(
          channelsRef.current,
          channelFromDetails(details),
          preferencesRef.current.maximumChannels,
        );
        if (result.status !== "added") return result;

        await saveChannels(result.channels);
        channelsRef.current = result.channels;
        setChannels(result.channels);
        return result;
      }),
    [enqueue],
  );

  const addChannelByHandle = useCallback(
    async (input: string) => {
      await loadPromiseRef.current;
      const handle = normalizeChannelHandle(input);
      const duplicate = channelsRef.current.some(
        (channel) =>
          normalizeChannelHandle(channel.handle).toLowerCase() ===
          handle.toLowerCase(),
      );
      if (duplicate) {
        return {
          status: "duplicate",
          channels: channelsRef.current,
        } satisfies AddChannelResult;
      }

      const limitError = validateChannelAddition(
        channelsRef.current.length,
        preferencesRef.current.maximumChannels,
      );
      if (limitError) {
        return {
          status: "limit",
          channels: channelsRef.current,
          message: limitError,
        } satisfies AddChannelResult;
      }

      const details = await fetchChannelDetails({ handle: input });
      return addChannelFromDetails(details);
    },
    [addChannelFromDetails],
  );

  const removeChannel = useCallback(
    (channelId: Channel["id"] | string) =>
      enqueue(async () => {
        await loadPromiseRef.current;
        const current = channelsRef.current;
        const next = removeChannelFromList(current, channelId);
        if (next.length === current.length) return;
        await saveChannels(next);
        channelsRef.current = next;
        setChannels(next);
      }),
    [enqueue],
  );

  const value = useMemo(
    () => ({
      channels,
      loaded,
      addChannelByHandle,
      addChannelFromDetails,
      removeChannel,
    }),
    [channels, loaded, addChannelByHandle, addChannelFromDetails, removeChannel],
  );

  return (
    <ChannelsContext.Provider value={value}>
      {children}
    </ChannelsContext.Provider>
  );
}

export function useChannels() {
  const value = useContext(ChannelsContext);
  if (!value) {
    throw new Error("useChannels must be used inside ChannelsProvider");
  }
  return value;
}
