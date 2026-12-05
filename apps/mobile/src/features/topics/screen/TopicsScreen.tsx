import { useAuth } from '@clerk/expo';
import { router, useFocusEffect } from 'expo-router';
import { styled } from 'nativewind';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { TAB_BAR_HEIGHT } from '@/components/app-tab-bar';
import { colors } from '@/styles/tokens';
import { getTopics } from '../api/api.topics';
import {
  filterTopics,
  formatLastExplained,
  STATUS_DISPLAY,
  type TopicFilter,
} from '../topicDisplay';
import type { TopicSummary } from '../types';

// SafeAreaView is a third-party component, so explicitly enable className.
const StyledSafeAreaView = styled(SafeAreaView);

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; topics: TopicSummary[] };

const FILTERS: { value: TopicFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'weak', label: 'Weak spots' },
  { value: 'mastered', label: 'Mastered' },
];

// Full class names: NativeWind only generates classes it finds written out in the source.
const CHIP_CLASSES = {
  danger: { chip: 'chip-danger', text: 'chip-danger-text' },
  warning: { chip: 'chip-warning', text: 'chip-warning-text' },
  success: { chip: 'chip-success', text: 'chip-success-text' },
} as const;

/** Opens the record screen, with the topic name filled in when one is given. */
function explain(topic?: string) {
  router.push(topic ? { pathname: '/record', params: { topic } } : '/record');
}

function TopicRow({ topic, first }: { topic: TopicSummary; first: boolean }) {
  const display = STATUS_DISPLAY[topic.status];
  const chip = CHIP_CLASSES[display.chip];
  const when = formatLastExplained(topic.lastExplainedAt);
  return (
    <Pressable
      testID={`topics-item-${topic.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${topic.name}, ${display.label}, retention ${display.retention} of 3, explained ${when}`}
      accessibilityHint="Explain this topic again"
      onPress={() => explain(topic.name)}
      className={`list-row active:bg-background ${first ? '' : 'list-row-divider'}`}
    >
      <View className="min-w-0 flex-1 gap-[6px]">
        <Text className="font-sans text-[15px] font-semibold text-text" numberOfLines={2}>
          {topic.name}
        </Text>
        <View className="row">
          <View className={chip.chip}>
            <View className="chip-dot" />
            <Text className={chip.text}>{display.label}</Text>
          </View>
          <Text className="body-sm text-muted">{when}</Text>
        </View>
      </View>
      <View className="strength-meter">
        {[1, 2, 3].map((segment) => (
          <View
            key={segment}
            className={`strength-segment ${segment <= display.retention ? 'strength-filled' : ''}`}
          />
        ))}
      </View>
    </Pressable>
  );
}

/** Lists the user's topics with search and filters (design "Topics"). */
export default function TopicsScreen() {
  const { getToken } = useAuth();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [filter, setFilter] = useState<TopicFilter>('all');
  const [query, setQuery] = useState('');

  /** Fetches the topics; the returned cleanup drops a response that arrives after blur. */
  const load = useCallback(() => {
    let active = true;
    getTopics(getToken)
      .then((topics) => active && setState({ status: 'success', topics }))
      .catch(() => active && setState({ status: 'error' }));
    return () => {
      active = false;
    };
  }, [getToken]);

  // Reload whenever the tab gains focus, so a topic explained a moment ago shows up.
  useFocusEffect(load);

  const visible = state.status === 'success' ? filterTopics(state.topics, filter, query) : [];

  return (
    <StyledSafeAreaView testID="screen-topics" className="app-shell" edges={['top', 'left', 'right']}>
      <View className="row-between min-h-[60px] w-full max-w-[600px] self-center px-margin py-sm">
        <Text accessibilityRole="header" className="headline-lg">
          Topics
        </Text>
        <Pressable
          testID="topics-add"
          accessibilityRole="button"
          accessibilityLabel="New topic"
          hitSlop={8}
          onPress={() => explain()}
          className="h-11 w-11 items-center justify-center rounded-full bg-primary-soft active:opacity-60"
        >
          <Icon name="add" size={22} color={colors.primaryLip} />
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="w-full max-w-[600px] self-center gap-md px-margin pt-xs"
        contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 20 }}
      >
        <View className="min-h-12 flex-row items-center gap-[10px] rounded-full border border-border bg-surface px-md">
          <Icon name="search" size={18} />
          <TextInput
            testID="topics-search"
            accessibilityLabel="Search topics"
            placeholder="Search topics"
            placeholderTextColor={colors.placeholder}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            autoCorrect={false}
            className="flex-1 py-sm font-sans text-[16px] text-text"
          />
        </View>

        <View className="row" accessibilityRole="radiogroup" accessibilityLabel="Filter topics">
          {FILTERS.map(({ value, label }) => {
            const on = filter === value;
            return (
              <Pressable
                key={value}
                testID={`topics-filter-${value}`}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                onPress={() => setFilter(value)}
                className={`min-h-9 justify-center rounded-full border px-[14px] ${on ? 'border-text bg-text' : 'border-border bg-surface'}`}
              >
                <Text
                  className={`font-sans text-[13px] font-semibold ${on ? 'text-surface' : 'text-text-secondary'}`}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {state.status === 'loading' && (
          <View className="row card" accessibilityLiveRegion="polite">
            <ActivityIndicator color={colors.primary} accessibilityLabel="Loading topics" />
            <Text className="body-md">Loading your topics…</Text>
          </View>
        )}

        {state.status === 'error' && (
          <View className="stack card" accessibilityLiveRegion="polite">
            <Text accessibilityRole="header" className="headline-sm">
              Could not load topics
            </Text>
            <Text accessibilityRole="alert" className="body-md text-muted">
              Check your connection and try again.
            </Text>
            <Pressable
              testID="topics-retry"
              accessibilityRole="button"
              onPress={() => {
                setState({ status: 'loading' });
                load();
              }}
              className="btn-primary active:bg-primary-pressed"
            >
              <Text className="btn-primary-text">Try again</Text>
            </Pressable>
          </View>
        )}

        {state.status === 'success' && state.topics.length === 0 && (
          <View testID="topics-empty" className="stack gap-sm card">
            <Text accessibilityRole="header" className="headline-sm">
              No topics yet
            </Text>
            <Text className="body-md text-muted">
              Explain something you learned and it will appear here.
            </Text>
            <Pressable
              testID="topics-empty-explain"
              accessibilityRole="button"
              onPress={() => explain()}
              className="btn-primary active:bg-primary-pressed"
            >
              <Text className="btn-primary-text">Explain a topic</Text>
            </Pressable>
          </View>
        )}

        {state.status === 'success' && state.topics.length > 0 && visible.length === 0 && (
          <Text testID="topics-no-match" className="text-center body-md text-muted" accessibilityLiveRegion="polite">
            No topics match.
          </Text>
        )}

        {visible.length > 0 && (
          <View className="overflow-hidden list">
            {visible.map((topic, index) => (
              <TopicRow key={topic.id} topic={topic} first={index === 0} />
            ))}
          </View>
        )}
      </ScrollView>
    </StyledSafeAreaView>
  );
}
