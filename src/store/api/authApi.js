import { createApi } from "@reduxjs/toolkit/query/react";
import { saveAuthTokens } from "@/lib/auth/token";
import { axiosBaseQuery } from "@/store/baseQuery";
import { setCredentials } from "@/store/slices/authSlice";

export const authApi = createApi({
  reducerPath: "authApi",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["User"],
  endpoints: (builder) => ({
    register: builder.mutation({
      query: (body) => ({
        url: "/api/v1/auth/register",
        method: "POST",
        data: body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        saveAuthTokens(data);
        dispatch(setCredentials({ user: data.user }));
      },
    }),
    login: builder.mutation({
      query: (body) => ({
        url: "/api/v1/auth/login",
        method: "POST",
        data: body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        saveAuthTokens(data);
        dispatch(setCredentials({ user: data.user }));
      },
    }),
    getMe: builder.query({
      query: () => ({ url: "/api/v1/auth/me" }),
      providesTags: ["User"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(setCredentials({ user: data }));
      },
    }),
    updateProfile: builder.mutation({
      query: (body) => ({
        url: "/api/v1/auth/me",
        method: "PATCH",
        data: body,
      }),
      invalidatesTags: ["User"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(setCredentials({ user: data }));
      },
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useGetMeQuery,
  useLazyGetMeQuery,
  useUpdateProfileMutation,
} = authApi;
