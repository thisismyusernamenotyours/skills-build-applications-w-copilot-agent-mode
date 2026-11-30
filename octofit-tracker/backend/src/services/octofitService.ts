import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';


type ServiceError = Error & { status: number };

function serviceError(message: string, status = 400): ServiceError {
  return Object.assign(new Error(message), { status });
}

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw serviceError('Activity details are required');

  const { userId, teamId, type, minutes } = input;
  if (typeof userId !== 'string' || !mongoose.isValidObjectId(userId)
    || typeof teamId !== 'string' || !mongoose.isValidObjectId(teamId)) {
    throw serviceError('Valid user and team IDs are required');
  }
  if (typeof type !== 'string' || !type.trim()
    || typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    throw serviceError('Activity type and positive minutes are required');
  }

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) throw serviceError('The selected user or team does not exist', 404);

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw serviceError('Team details are required');

  const { name, mascot } = input;
  const members = input.members ?? [];
  if (typeof name !== 'string' || !name.trim()) throw serviceError('Team name is required');
  if (typeof mascot !== 'string' || !mascot.trim()) throw serviceError('Team mascot is required');
  if (!Array.isArray(members)) throw serviceError('Team members must be an array of user IDs');

  const memberIds: string[] = [];
  for (const member of members) {
    if (typeof member !== 'string' || !mongoose.isValidObjectId(member)) {
      throw serviceError('Team members must be valid user IDs');
    }
    if (!memberIds.includes(member)) memberIds.push(member);
  }

  if (memberIds.length > 0) {
    const existingMembers = await User.countDocuments({ _id: { $in: memberIds } });
    if (existingMembers !== memberIds.length) throw serviceError('One or more team members do not exist', 404);
  }

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().select('_id name').lean(),
    Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const totalsByTeam = new Map(totals.map(({ _id, totalPoints }) => [String(_id), totalPoints]));
  return teams
    .map((team) => ({ teamName: team.name, totalPoints: totalsByTeam.get(String(team._id)) ?? 0 }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

function activityFocus(type: string): string {
  const normalizedType = type.trim().toLowerCase();
  if (['run', 'running', 'cycle', 'cycling', 'walk', 'walking', 'swim', 'swimming'].includes(normalizedType)) {
    return 'endurance';
  }
  if (['yoga', 'stretch', 'stretching'].includes(normalizedType)) return 'mobility';
  return normalizedType;
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw serviceError('No user found for that email address', 404);

  const workouts = await Workout.find().lean();
  const goal = user.fitnessGoal.trim().toLowerCase();
  const goalWorkout = workouts.find((workout) => workout.focus.toLowerCase() === goal);
  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const recentFocus = recentActivity ? activityFocus(recentActivity.type) : undefined;
  const activityWorkout = recentFocus
    ? workouts.find((workout) => workout.focus.toLowerCase() === recentFocus)
    : undefined;
  const workout = goalWorkout ?? activityWorkout;
  if (!workout) return [];

  const reason = goalWorkout
    ? `Recommended because it matches your ${user.fitnessGoal} fitness goal.`
    : `Recommended based on your recent ${recentActivity?.type} activity.`;
  return [{ ...workout, reason }];
}

export { User };
