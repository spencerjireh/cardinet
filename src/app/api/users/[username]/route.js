import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getUserFromToken } from "@/lib/utils";

export async function GET(request, { params }) {
  // Await params before using its properties
  const resolvedParams = await params;
  const username = resolvedParams.username;

  try {
    // Get the user profile
    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        createdAt: true,
        posts: {
          select: {
            id: true,
            title: true,
            createdAt: true,
            group: {
              select: {
                name: true,
              },
            },
            _count: {
              select: {
                comments: true,
                votes: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
        comments: {
          select: {
            id: true,
            content: true,
            createdAt: true,
            post: {
              select: {
                id: true,
                title: true,
                group: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 10,
        },
        // Get friends that the user has added
        friendsAdded: {
          select: {
            friend: {
              select: {
                id: true,
                username: true,
              },
            },
          },
        },
        // Get users who have added this user as a friend
        friendsOf: {
          select: {
            user: {
              select: {
                id: true,
                username: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Transform friendsAdded and friendsOf into a single friends array
    const friends = [
      ...user.friendsAdded.map((relation) => relation.friend),
      ...user.friendsOf.map((relation) => relation.user),
    ];

    // Remove the original friendsAdded and friendsOf and add the combined friends
    const { friendsAdded, friendsOf, ...userWithoutFriendRelations } = user;
    const userWithFriends = {
      ...userWithoutFriendRelations,
      friends,
    };

    // Check if the requester is logged in
    const requestUser = await getUserFromToken(request);

    // Get upvoted and downvoted content
    // Important: We're now making this available regardless of who's viewing the profile
    // This is for demo purposes - in a production app, you'd likely want privacy controls
    const upvotedContent = await getVotedContent(user.id, 1);
    const downvotedContent = await getVotedContent(user.id, -1);

    // Add the upvoted and downvoted content to the user object
    userWithFriends.upvotedContent = upvotedContent;
    userWithFriends.downvotedContent = downvotedContent;

    return NextResponse.json(userWithFriends);
  } catch (error) {
    console.error("Error fetching user:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Helper function to get voted content (posts and comments)
async function getVotedContent(userId, voteValue) {
  try {
    // Get votes with the specified value
    const votes = await prisma.vote.findMany({
      where: {
        userId: userId,
        value: voteValue,
      },
      include: {
        post: {
          select: {
            id: true,
            title: true,
            createdAt: true,
            group: {
              select: {
                name: true,
              },
            },
          },
        },
        comment: {
          select: {
            id: true,
            content: true,
            createdAt: true,
            post: {
              select: {
                id: true,
                title: true,
                group: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // Format the votes data for easier consumption by the frontend
    return votes
      .map((vote) => {
        if (vote.post) {
          return {
            ...vote.post,
            type: "post",
          };
        } else if (vote.comment) {
          return {
            ...vote.comment,
            type: "comment",
          };
        }
        return null;
      })
      .filter(Boolean);
  } catch (error) {
    console.error("Error getting voted content:", error);
    return [];
  }
}

export async function PUT(request, { params }) {
  // Await params before using its properties
  const resolvedParams = await params;
  const username = resolvedParams.username;

  try {
    // Get the current user from the request
    const currentUser = await getUserFromToken(request);

    console.log("Current user from token:", currentUser);

    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Try to get the user by username from URL
    let user = await prisma.user.findUnique({
      where: { username },
    });

    // If user not found by URL username, check if current user is trying to update themselves
    // This handles the case where username has changed and URL has old username
    if (!user) {
      user = await prisma.user.findUnique({
        where: { id: currentUser.userId },
      });

      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }
    }

    console.log("User to update:", user);

    // Check if the current user is allowed to edit this profile
    console.log("Comparing:", currentUser.userId, "vs", user.id);
    if (currentUser.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { username: newUsername, email, birthday, phoneNumber } = body;

    // Validate required fields
    if (!newUsername || !email) {
      return NextResponse.json({ error: "Username and email are required" }, { status: 400 });
    }

    // Check if username is being changed and if it's already taken
    if (newUsername !== user.username) {
      const existingUser = await prisma.user.findUnique({
        where: { username: newUsername },
      });

      if (existingUser) {
        return NextResponse.json({ error: "Username already taken" }, { status: 400 });
      }
    }

    // Check if email is being changed and if it's already taken
    if (email !== user.email) {
      const existingEmail = await prisma.user.findUnique({
        where: { email },
      });
      
      if (existingEmail) {
        return NextResponse.json({ error: "Email already taken" }, { status: 400 });
      }
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: "Invalid email format" }, { status: 400 });
    }

    // Validate username format (alphanumeric and underscores only)
    const usernameRegex = /^[a-zA-Z0-9_]+$/;
    if (!usernameRegex.test(newUsername)) {
      return NextResponse.json({ error: "Username can only contain letters, numbers, and underscores" }, { status: 400 });
    }

    // Validate birthday if provided
    let parsedBirthday = null;
    if (birthday) {
      parsedBirthday = new Date(birthday);
      if (isNaN(parsedBirthday.getTime())) {
        return NextResponse.json({ error: "Invalid birthday format" }, { status: 400 });
      }
      
      // Check if birthday is not in the future and user is at least 13 years old
      const now = new Date();
      const minAge = new Date(now.getFullYear() - 13, now.getMonth(), now.getDate());
      if (parsedBirthday > now) {
        return NextResponse.json({ error: "Birthday cannot be in the future" }, { status: 400 });
      }
      if (parsedBirthday > minAge) {
        return NextResponse.json({ error: "You must be at least 13 years old" }, { status: 400 });
      }
    }

    // Update the user
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        username: newUsername,
        email,
        birthday: parsedBirthday,
        phoneNumber: phoneNumber || null,
      },
      select: {
        id: true,
        username: true,
        email: true,
        birthday: true,
        phoneNumber: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      user: updatedUser,
      usernameChanged: newUsername !== user.username
    });

  } catch (error) {
    console.error("Error updating user:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
