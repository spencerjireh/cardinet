import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import EditProfileClient from "./client";
import prisma from "@/lib/db";

export async function generateMetadata({ params }) {
  // Await params before using its properties
  const resolvedParams = await params;
  const username = resolvedParams.username;

  return {
    title: `Edit ${username} - Cardinet`,
    description: `Edit profile for ${username}`,
  };
}

export default async function EditProfilePage(props) {
  // Resolve props before passing to client component
  const resolvedProps = {
    ...props,
    params: await props.params,
    searchParams: await props.searchParams,
  };

  const { username } = resolvedProps.params;

  try {
    // Try to get current user from JWT token
    const cookieStore = await cookies();
    const token = cookieStore.get("token");
    let currentUserId = null;

    if (token) {
      try {
        const decoded = jwt.verify(token.value, process.env.JWT_SECRET);
        currentUserId = decoded.userId;
      } catch (err) {
        // Invalid token, continue without current user
      }
    }

    // Try to find user by username in URL
    let user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        email: true,
        birthday: true,
        phoneNumber: true,
        createdAt: true,
      },
    });

    // If user not found by URL username but we have a current user,
    // check if current user is trying to access their own edit page with old username
    if (!user && currentUserId) {
      const currentUser = await prisma.user.findUnique({
        where: { id: currentUserId },
        select: {
          id: true,
          username: true,
          email: true,
          birthday: true,
          phoneNumber: true,
          createdAt: true,
        },
      });

      if (currentUser) {
        // Redirect to edit page with current username
        redirect(`/user/${currentUser.username}/edit`);
      }
    }

    if (!user) {
      notFound();
    }

    // Serialize the user object for client component (convert Date to string)
    const serializedUser = {
      ...user,
      birthday: user.birthday ? user.birthday.toISOString() : null,
      createdAt: user.createdAt.toISOString(),
    };

    return <EditProfileClient user={serializedUser} {...resolvedProps} />;
  } catch (error) {
    console.error("Error loading edit profile page:", error);
    notFound();
  }
}