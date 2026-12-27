import {cloudClient} from "./cloud-catalog.js";

export const signIn = async (email, password) => {
  const {data, error} = await cloudClient().auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;

  return data;
};

export const signOut = async () => {
  const {error} = await cloudClient().auth.signOut();

  if (error) throw error;
};

export const getSession = async () => {
  const {data, error} = await cloudClient().auth.getSession();

  if (error) throw error;

  return data.session;
};

export const onAuthChange = (callback) => {
  const {data} = cloudClient().auth.onAuthStateChange((_event, session) => {
    callback(session);
  });

  return () => data.subscription.unsubscribe();
};
