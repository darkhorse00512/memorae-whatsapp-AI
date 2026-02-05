import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

// Cloudflare R2 configuration for avatar uploads
const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME || "imaginecalendar";
// Use storage URL for avatars: https://151793185a75c090e0ada1d64450f980.r2.cloudflarestorage.com
// Can be set via R2_STORAGE_URL env var, or defaults to account ID format
const R2_STORAGE_URL = process.env.R2_STORAGE_URL || (R2_ACCOUNT_ID ? `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com` : "https://151793185a75c090e0ada1d64450f980.r2.cloudflarestorage.com");

function getS3Client() {
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
    throw new Error("Missing R2 credentials. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY.");
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: R2_ACCESS_KEY_ID,
      secretAccessKey: R2_SECRET_ACCESS_KEY,
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const cookieStore = await cookies();
    const token = cookieStore.get("auth-token")?.value;
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    const userId = payload.userId;
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "No file provided" },
        { status: 400 }
      );
    }

    // Validate file type (only images for avatars)
    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { success: false, error: "Only image files are allowed for avatars." },
        { status: 400 }
      );
    }

    // Check file size (5MB max for avatars)
    const MAX_AVATAR_SIZE = 5 * 1024 * 1024; // 5MB
    if (file.size > MAX_AVATAR_SIZE) {
      return NextResponse.json(
        { success: false, error: "Avatar image must be less than 5MB." },
        { status: 400 }
      );
    }

    if (!R2_STORAGE_URL) {
      throw new Error("Missing R2_STORAGE_URL. Set it to your R2 storage endpoint (e.g., https://<ACCOUNT_ID>.r2.cloudflarestorage.com).");
    }

    // Generate unique file key for avatar: avatar/{userId}/{timestamp}-{filename}
    const timestamp = Date.now();
    const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const fileExtension = sanitizedFileName.split('.').pop() || 'jpg';
    const fileKey = `avatar/${userId}/${timestamp}.${fileExtension}`;
    const fileId = `${userId}_${timestamp}_avatar`;

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    try {
      // Upload to R2
      const s3Client = getS3Client();
      const command = new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: fileKey,
        Body: buffer,
        ContentType: file.type || "image/jpeg",
        Metadata: {
          originalName: file.name,
          userId: userId,
          uploadedAt: new Date().toISOString(),
          type: "avatar",
        },
      });

      await s3Client.send(command);

      // Generate storage URL: https://151793185a75c090e0ada1d64450f980.r2.cloudflarestorage.com/avatar/{userId}/{filename}
      const avatarUrl = `${R2_STORAGE_URL}/${fileKey}`;

      return NextResponse.json({
        success: true,
        id: fileId,
        key: fileKey,
        url: avatarUrl,
        thumbnailUrl: avatarUrl, // Same URL for avatar
      });
    } catch (r2Error) {
      console.error("R2 upload error:", r2Error);
      
      // Fallback: Convert to base64 data URL if R2 fails
      const base64 = buffer.toString("base64");
      const mimeType = file.type || "image/jpeg";
      const dataUrl = `data:${mimeType};base64,${base64}`;

      return NextResponse.json({
        success: true,
        id: fileId,
        url: dataUrl,
        thumbnailUrl: dataUrl,
        warning: "Stored locally - R2 upload failed",
      });
    }
  } catch (error) {
    console.error("Avatar upload error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Upload failed",
      },
      { status: 500 }
    );
  }
}

export const config = {
  api: {
    bodyParser: false,
  },
};

