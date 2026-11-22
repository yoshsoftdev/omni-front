import { apiClient } from "@/services/api/client";

export type StartEmbeddedSignupResponse = {
  session_id: string;
  oauth_state: string;
  status: string;
  expires_at: string;
};

export type CompleteEmbeddedSignupResponse = {
  channel_id: string;
  status: string;
  business_id?: string;
  waba_id?: string;
  phone_number_id?: string;
  phone_number?: string;
};

export type EmbeddedSignupStatusResponse = {
  session_id: string;
  status: string;
  business_id?: string;
  waba_id?: string;
  phone_number_id?: string;
  error_message?: string;
  expires_at: string;
  completed_at?: string;
};

/** Business details entered once in Omni-Chan and pre-filled into the Meta signup window. */
export type BusinessProfile = {
  name: string;
  email: string;
  website: string;
  phone: { code: string; number: string };
  address: {
    streetAddress1: string;
    streetAddress2: string;
    city: string;
    state: string;
    zipPostal: string;
    country: string;
  };
};

export const emptyBusinessProfile = (): BusinessProfile => ({
  name: "",
  email: "",
  website: "",
  phone: { code: "", number: "" },
  address: { streetAddress1: "", streetAddress2: "", city: "", state: "", zipPostal: "", country: "" },
});

export const embeddedSignupService = {
  async getBusinessProfile() {
    const response = await apiClient.get<BusinessProfile>("/embedded-signup/business-profile");
    const saved = response.data;
    const empty = emptyBusinessProfile();
    return {
      ...empty,
      ...saved,
      phone: { ...empty.phone, ...saved?.phone },
      address: { ...empty.address, ...saved?.address },
    };
  },

  async saveBusinessProfile(profile: BusinessProfile) {
    const response = await apiClient.put<BusinessProfile>("/embedded-signup/business-profile", profile);
    return response.data!;
  },

  /** Start signup without creating a channel row (channel is created on successful complete). */
  async startDraft() {
    const response = await apiClient.post<StartEmbeddedSignupResponse>("/embedded-signup/start");
    return response.data!;
  },

  async completeDraft(
    sessionId: string,
    body: {
      code: string;
      oauth_state: string;
      business_id?: string;
      waba_id: string;
      phone_number_id: string;
    },
  ) {
    const response = await apiClient.post<CompleteEmbeddedSignupResponse>(
      `/embedded-signup/${sessionId}/complete`,
      body,
    );
    return response.data!;
  },

  /** Existing channel re-authorization flow. */
  async start(channelId: string) {
    const response = await apiClient.post<StartEmbeddedSignupResponse>(
      `/channels/${channelId}/embedded-signup/start`,
    );
    return response.data!;
  },

  async complete(
    channelId: string,
    sessionId: string,
    body: {
      code: string;
      oauth_state: string;
      business_id?: string;
      waba_id: string;
      phone_number_id: string;
    },
  ) {
    const response = await apiClient.post<CompleteEmbeddedSignupResponse>(
      `/channels/${channelId}/embedded-signup/${sessionId}/complete`,
      body,
    );
    return response.data!;
  },

  async getStatus(channelId: string, sessionId: string) {
    const response = await apiClient.get<EmbeddedSignupStatusResponse>(
      `/channels/${channelId}/embedded-signup/${sessionId}`,
    );
    return response.data!;
  },
};
