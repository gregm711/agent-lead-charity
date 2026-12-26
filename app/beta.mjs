export function subscriber(data) {
  if (data?.consent !== true || data.fax || typeof data.email !== "string")
    throw new Error("Please choose to join the beta list.");
  const email = data.email.trim().toLowerCase();
  const [local] = email.split("@");
  if (
    email.length > 254 ||
    local.length > 64 ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    email.includes("..") ||
    !/^[a-z0-9._%+'-]+@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(
      email,
    )
  )
    throw new Error("Enter a valid email address.");
  return { email, consent: "beta-and-research-v1" };
}
