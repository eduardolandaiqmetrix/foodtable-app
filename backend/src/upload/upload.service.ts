import { Injectable } from "@nestjs/common";
import { v2 as cloudinary } from "cloudinary";
import * as fs from "fs";
import * as path from "path";

@Injectable()
export class UploadService {
  constructor() {
    // Configure Cloudinary if credentials are provided
    if (process.env.CLOUDINARY_CLOUD_NAME) {
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
      });
    }
  }

  async uploadImage(
    file: Express.Multer.File,
    folder: string,
  ): Promise<string> {
    // Check if running in production (Cloudinary configured)
    if (process.env.CLOUDINARY_CLOUD_NAME) {
      return this.uploadToCloudinary(file, folder);
    } else {
      return this.uploadLocally(file, folder);
    }
  }

  private async uploadToCloudinary(
    file: Express.Multer.File,
    folder: string,
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            folder: `foodtable/${folder}`,
            resource_type: "image",
          },
          (error, result) => {
            if (error) {
              reject(error);
            } else {
              resolve(result.secure_url);
            }
          },
        )
        .end(file.buffer);
    });
  }

  private async uploadLocally(
    file: Express.Multer.File,
    folder: string,
  ): Promise<string> {
    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(process.cwd(), "uploads", folder);
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Generate unique filename
    const filename = `${Date.now()}-${file.originalname}`;
    const filepath = path.join(uploadsDir, filename);

    // Write file to disk
    fs.writeFileSync(filepath, file.buffer);

    // Return relative URL path
    return `/uploads/${folder}/${filename}`;
  }

  async deleteImage(imageUrl: string): Promise<void> {
    if (!imageUrl) return;

    // Check if it's a Cloudinary URL
    if (imageUrl.includes("cloudinary.com")) {
      const publicId = this.extractCloudinaryPublicId(imageUrl);
      if (publicId) {
        await cloudinary.uploader.destroy(publicId);
      }
    } else {
      // Delete local file
      const filepath = path.join(process.cwd(), imageUrl);
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
      }
    }
  }

  private extractCloudinaryPublicId(url: string): string | null {
    try {
      const parts = url.split("/");
      const uploadIndex = parts.indexOf("upload");
      if (uploadIndex !== -1) {
        const pathParts = parts.slice(uploadIndex + 2);
        const filename = pathParts.join("/");
        return filename.replace(/\.[^/.]+$/, ""); // Remove extension
      }
      return null;
    } catch {
      return null;
    }
  }
}
