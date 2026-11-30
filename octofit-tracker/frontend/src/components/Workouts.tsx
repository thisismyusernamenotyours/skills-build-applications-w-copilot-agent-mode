import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Workout = { title: string; reason?: string; focus?: string; minutes?: number };

const loadSuggestions = () => getJson<{ suggestions: Workout[] }>('/api/workouts/suggestions/mona%40example.com').then(({ suggestions }) => suggestions);

export default function Workouts() {
  return (
    <CapabilityCard<Workout>
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      load={loadSuggestions}
      emptyMessage="No workout suggestions yet."
      renderItem={(workout) => `${workout.title} — ${workout.reason ?? workout.focus ?? `${workout.minutes ?? ''} minutes`}`}
    />
  );
}
