import { api ,buildUrl,ApiError,getToken } from '@/lib/api'


// ═══════════════════════════════════════════════════════════════════════
// VIDEO CONFERENCE (LiveKit)
// ═══════════════════════════════════════════════════════════════════════
export const LIVEKIT_WS_URL = "wss://meet.rhmanager.site";

export type VideoMeetStatus = "planned" | "active" | "ended";

export interface VideoMeet {
    id: string;
    entreprise_id: string;
    titre: string;
    room_name: string;
    created_by: string;
    participants: string[];
    scheduled_at?: string | null;
    duration_min: number;
    status: VideoMeetStatus;
    created_at: string;
}

export interface VideoJoinResult {
    server_url?: string;
    url: string;
    room: string;
    token: string;
    meet: VideoMeet;
}

export interface VideoCreatePayload {
    titre?: string;
    created_by: string;
    participants?: string[];
    scheduled_at?: string | null;
    duration_min?: number;
}

export async function videoCreateMeet(
    payload: VideoCreatePayload,
): Promise<VideoMeet> {
    return api("/video/meets", {
        method: "POST",
        body: payload,
        rawJson: true,
    });
}

export async function videoJoinMeet(
    meetId: string,
    payload: { user_id: string; user_name: string },
): Promise<VideoJoinResult> {
    return api(`/video/meets/${meetId}/join`, {
        method: "POST",
        body: payload,
        rawJson: true,
    });
}

export async function videoListMeets(): Promise<VideoMeet[]> {
    return api("/video/meets", { rawJson: true });
}

export async function videoEndMeet(meetId: string): Promise<VideoMeet> {
    return api(`/video/meets/${meetId}/end`, {
        method: "PATCH",
        rawJson: true,
    });
}

export async function videoInviteParticipants(
    meetId: string,
    participantIds: string[],
) {
    return api(`/video/meets/${meetId}/invite`, {
        method: "POST",
        body: { participants: participantIds },
        rawJson: true,
    });
}
