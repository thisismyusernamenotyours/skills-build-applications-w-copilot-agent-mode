import { CapabilityCard } from './CapabilityCard.js';

type Workout = { title: string; reason?: string; focus?: string; minutes?: number };

export default function Workouts() {
  return (
    <CapabilityCard<Workout>
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      path="/api/workouts/suggestions/mona%40example.com"
      collection="suggestions"
      emptyMessage="No workout suggestions yet."
      renderItem={(workout) => `${workout.title} — ${workout.reason ?? workout.focus ?? `${workout.minutes ?? ''} minutes`}`}
    />
  );
}
