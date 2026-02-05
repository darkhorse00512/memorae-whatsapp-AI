"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTRPC } from "@/trpc/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useSetupRedirect } from "@/hooks/use-setup-redirect";
import { Button } from "@imaginecalendar/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@imaginecalendar/ui/card";
import { Label } from "@imaginecalendar/ui/label";
import { Input } from "@imaginecalendar/ui/input";
import { useToast } from "@imaginecalendar/ui/use-toast";
import { useZodForm } from "@/hooks/use-zod-form";
import { z } from "zod";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@imaginecalendar/ui/select";
import { Calendar } from "@imaginecalendar/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@imaginecalendar/ui/popover";
import { CalendarIcon, Upload, X, Loader2 } from "lucide-react";
import {
  AGE_GROUP_OPTIONS,
  GENDER_OPTIONS,
  COUNTRY_OPTIONS
} from "@imaginecalendar/database/constants/onboarding";
import { format } from "date-fns";
import { uploadAvatarToCloudflare } from "@/lib/cloudflare-upload";
import { convertAvatarUrlToPublic } from "@/lib/avatar-url";

// Define the form schema
const profileSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  company: z.string().optional(),
  phone: z.string().min(10, "Valid phone number required"),
  country: z.string().optional(),
  ageGroup: z.enum(["18-25", "26-35", "36-45", "46 and over"]),
  gender: z.preprocess(
    (val) => {
      // Convert empty string to undefined before validation
      if (val === "" || val === null) return undefined;
      return val;
    },
    z.enum(["male", "female", "other", "prefer_not_to_say"]).optional()
  ),
  birthday: z.date().optional(),
  timezone: z.string().min(1, "Timezone is required"),
  utcOffset: z.string().min(1, "UTC offset is required"),
  avatarUrl: z.string().optional(),
});

export default function ProfilePage() {
  // Redirect if setup is incomplete
  useSetupRedirect();
  const router = useRouter();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { user: clerkUser } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [birthdayPopoverOpen, setBirthdayPopoverOpen] = useState(false);
  const [originalPhone, setOriginalPhone] = useState<string>("");
  const [timezones, setTimezones] = useState<string[]>([]);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null);

  // Fetch current user data
  const { data: user, isLoading, error } = useQuery(
    trpc.user.me.queryOptions()
  );

  // Initialize form with Zod
  const form = useZodForm(profileSchema, {
    mode: "onBlur",
    defaultValues: {
      firstName: "",
      lastName: "",
      company: "",
      phone: "",
      country: "",
      ageGroup: "26-35" as const,
      gender: undefined,
      birthday: undefined,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      utcOffset: "",
      avatarUrl: "",
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting: isFormSubmitting },
    reset,
    setValue,
    watch,
    getValues,
  } = form;

  const birthday = watch("birthday");
  const country = watch("country");
  const ageGroup = watch("ageGroup");
  const gender = watch("gender");
  const firstName = watch("firstName");
  const lastName = watch("lastName");
  const phone = watch("phone");
  const company = watch("company");
  const timezone = watch("timezone");

  // Fetch timezone list on mount
  useEffect(() => {
    const fetchTimezones = async () => {
      try {
        const response = await fetch("https://worldtimeapi.org/api/timezone");
        if (response.ok) {
          const data = await response.json();
          setTimezones(data);
        }
      } catch (error) {
        console.error("Failed to fetch timezones:", error);
      }
    };
    fetchTimezones();
  }, []);

  // Fetch UTC offset when timezone changes
  useEffect(() => {
    if (timezone && timezone !== user?.timezone) {
      // Only fetch if timezone actually changed from the user's current timezone
      const fetchUtcOffset = async () => {
        try {
          const queryOpts = trpc.user.getTimezoneDetails.queryOptions({ timezone });
          const result = await queryClient.fetchQuery(queryOpts);
          if (result.utcOffset) {
            console.log("Setting utcOffset to:", result.utcOffset, "for timezone:", timezone);
            setValue("utcOffset", result.utcOffset, { shouldValidate: true, shouldDirty: true });
          } else {
            console.warn("No utcOffset returned for timezone:", timezone);
          }
        } catch (error) {
          console.error("Failed to fetch UTC offset:", error);
          toast({
            title: "Failed to fetch timezone offset",
            description: "Please try selecting the timezone again.",
            variant: "destructive",
          });
        }
      };
      fetchUtcOffset();
    }
  }, [timezone, trpc, queryClient, setValue, user?.timezone, toast]);

  // Update form when user data is loaded
  useEffect(() => {
    if (user) {
      const phoneValue = user.phone || "";
      setOriginalPhone(phoneValue);

      const countryValue = user.country || "";
      const ageGroupValue = (user.ageGroup as "18-25" | "26-35" | "36-45" | "46 and over") || "26-35";
      const genderValue = user.gender as "male" | "female" | "other" | "prefer_not_to_say" | undefined;

      const formData = {
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        company: user.company || "",
        phone: phoneValue,
        country: countryValue,
        ageGroup: ageGroupValue,
        gender: genderValue,
        birthday: user.birthday ? new Date(user.birthday) : undefined,
        timezone: user.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
        utcOffset: user.utcOffset || "",
        avatarUrl: user.avatarUrl || "",
      };

      reset(formData, { keepDefaultValues: false });
      
      // Set avatar preview based on user's avatar URL
      // Only show preview if avatarUrl exists and is not null/empty
      if (user.avatarUrl && user.avatarUrl !== null && user.avatarUrl.trim() !== "") {
        // Convert storage URL to public URL if needed
        const convertedUrl = convertAvatarUrlToPublic(user.avatarUrl);
        setAvatarPreview(convertedUrl);
      } else {
        // avatarUrl is null or empty - show initials
        setAvatarPreview(null);
      }
      
      // Also sync with form value
      const currentAvatarUrl = watch("avatarUrl");
      if (currentAvatarUrl && currentAvatarUrl.trim() !== "") {
        setAvatarPreview(currentAvatarUrl);
      } else if (!user.avatarUrl || user.avatarUrl.trim() === "") {
        setAvatarPreview(null);
      }

      // If timezone is set but utcOffset is missing, fetch it
      if (formData.timezone && !formData.utcOffset) {
        const fetchUtcOffset = async () => {
          try {
            const queryOpts = trpc.user.getTimezoneDetails.queryOptions({ timezone: formData.timezone });
            const result = await queryClient.fetchQuery(queryOpts);
            if (result.utcOffset) {
              setValue("utcOffset", result.utcOffset, { shouldValidate: true, shouldDirty: true });
            }
          } catch (error) {
            console.error("Failed to fetch UTC offset for initial load:", error);
          }
        };
        fetchUtcOffset();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Sync avatar preview when user data changes (after mutation completes)
  // This ensures the preview is always in sync with the database avatar_url
  useEffect(() => {
    if (user) {
      // Always sync avatarPreview with user.avatarUrl from database
      // This ensures the display always uses avatar_url as the source of truth
      if (user.avatarUrl && user.avatarUrl !== null && typeof user.avatarUrl === 'string' && user.avatarUrl.trim() !== "") {
        // Convert storage URL to public URL if needed, then update preview
        const convertedUrl = convertAvatarUrlToPublic(user.avatarUrl);
        setAvatarPreview(convertedUrl);
      } else {
        // avatarUrl is null or empty in database - clear preview to show initials
        setAvatarPreview(null);
      }
    }
  }, [user?.avatarUrl]);

  // Update mutation
  const updateProfileMutation = useMutation(
    trpc.user.update.mutationOptions({
      onSuccess: async (updatedUser, variables) => {
        const phoneChanged = variables.phone !== originalPhone;
        
        // Update avatar preview immediately based on what was sent
        // If avatarUrl is in variables, use it (null means removed)
        if ('avatarUrl' in variables) {
          if (variables.avatarUrl && variables.avatarUrl !== null && typeof variables.avatarUrl === 'string' && variables.avatarUrl.trim() !== "") {
            // Convert storage URL to public URL if needed, then set preview
            const convertedUrl = convertAvatarUrlToPublic(variables.avatarUrl);
            setAvatarPreview(convertedUrl);
          } else {
            // avatarUrl was explicitly set to null, meaning removed - show initials
            setAvatarPreview(null);
          }
        }
        
        // Invalidate and refetch queries to ensure we have the latest data
        await queryClient.invalidateQueries({
          queryKey: trpc.user.me.queryKey(),
        });
        
        // Refetch user data to ensure avatarUrl is updated everywhere
        await queryClient.refetchQueries({
          queryKey: trpc.user.me.queryKey(),
        });
        if (variables.phone) {
          setOriginalPhone(variables.phone);
        }
        if (phoneChanged) {
          // Phone was changed, redirect to verification page
          toast({
            title: "Profile updated",
            description: "Your new phone number needs to be verified.",
            variant: "success",
            duration: 2000,
          });
          setIsSubmitting(false);
          // Small delay to ensure toast is visible
          await new Promise(resolve => setTimeout(resolve, 500));
          router.push('/settings/whatsapp?from=profile');
        } else {
          // Phone wasn't changed, just show success
          toast({
            title: "Profile updated",
            description: "Your profile has been updated successfully.",
            variant: "success",
          });
          setIsSubmitting(false);
          router.refresh();
        }
      },
      onError: (error) => {
        toast({
          title: "Update failed",
          description: "Failed to update profile. Please try again.",
          variant: "error",
          duration: 3500,
        });
        setIsSubmitting(false);
      },
    })
  );

  // Handle avatar file selection
  const handleAvatarFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file (JPEG, PNG, GIF, or WebP).",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (5MB max for avatars)
    const MAX_AVATAR_SIZE = 5 * 1024 * 1024; // 5MB
    if (file.size > MAX_AVATAR_SIZE) {
      toast({
        title: "File too large",
        description: "Avatar image must be less than 5MB. Please choose a smaller image.",
        variant: "destructive",
      });
      return;
    }

    setSelectedAvatarFile(file);
    
    // Create temporary preview for immediate feedback (optional, for better UX)
    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
    
    // Upload avatar to Cloudflare using dedicated avatar upload endpoint
    setIsUploadingAvatar(true);
    try {
      // Upload avatar using dedicated endpoint that saves to /avatar path with storage URL
      const result = await uploadAvatarToCloudflare(file, user?.id || "");

      // Same check as files page: if (!result.success) { throw new Error(result.error || "Upload failed"); }
      if (!result.success) {
        throw new Error(result.error || "Upload failed");
      }

      // Same pattern as files page: cloudflareUrl: result.url!
      // Files page uses: cloudflareUrl: result.url!
      if (!result.url) {
        throw new Error("Upload succeeded but no URL was returned");
      }

      // Validate URL format (should be Cloudflare R2 URL, not data URL)
      if (result.url.startsWith('data:')) {
        throw new Error("Failed to upload to Cloudflare. Please try again.");
      }

      // Update form value with Cloudflare URL (same as files page uses result.url!)
      // Files page: cloudflareUrl: result.url!
      setValue("avatarUrl", result.url, { shouldValidate: true, shouldDirty: true });
      
      // Replace temporary preview with Cloudflare URL (convert storage URL to public URL if needed)
      const convertedUrl = convertAvatarUrlToPublic(result.url);
      setAvatarPreview(convertedUrl);
      
      toast({
        title: "Avatar uploaded",
        description: "Your profile image has been uploaded successfully.",
        variant: "success",
      });
    } catch (error) {
      console.error("Avatar upload error:", error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to upload avatar. Please try again.",
        variant: "destructive",
      });
      // Revert to previous avatar or null (convert storage URL to public URL if needed)
      const previousUrl = user?.avatarUrl && user.avatarUrl !== null && typeof user.avatarUrl === 'string' && user.avatarUrl.trim() !== "" ? user.avatarUrl : null;
      setAvatarPreview(convertAvatarUrlToPublic(previousUrl));
      setSelectedAvatarFile(null);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Handle avatar removal
  const handleRemoveAvatar = () => {
    setAvatarPreview(null);
    setSelectedAvatarFile(null);
    // Set to empty string - will be converted to null in mutation
    setValue("avatarUrl", "", { shouldValidate: true, shouldDirty: true });
    // Also clear the file input
    const fileInput = document.getElementById("avatar-upload") as HTMLInputElement;
    if (fileInput) {
      fileInput.value = "";
    }
    toast({
      title: "Avatar removed",
      description: "Your profile picture will be removed when you save changes.",
      variant: "default",
    });
  };

  // Get user initials for avatar fallback
  // Use first letter of firstName + first letter of lastName
  const getInitials = () => {
    if (!user) return "U";
    
    // Use firstName and lastName directly
    if (user.firstName && user.lastName) {
      const firstInitial = user.firstName.trim()[0]?.toUpperCase() || "";
      const lastInitial = user.lastName.trim()[0]?.toUpperCase() || "";
      if (firstInitial && lastInitial) {
        return `${firstInitial}${lastInitial}`;
      }
    }
    
    // Fallback: use firstName only
    if (user.firstName && user.firstName.trim().length > 0) {
      return user.firstName.trim()[0].toUpperCase();
    }
    
    // Fallback: use name field (deprecated)
    if (user.name && user.name.trim().length > 0) {
      const parts = user.name.trim().split(" ");
      if (parts.length >= 2 && parts[0] && parts[1]) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      }
      return user.name.trim().substring(0, 2).toUpperCase();
    }
    
    // Fallback: use email
    if (user.email && user.email.trim().length > 0) {
      return user.email.trim()[0].toUpperCase();
    }
    
    return "U";
  };

  // Always use blue background with white text for initials
  const getAvatarColor = () => {
    return "from-blue-500 to-blue-600";
  };

  function onSubmit(values: z.infer<typeof profileSchema>) {
    console.log("✅ onSubmit called with values:", values);
    console.log("Form errors:", errors);

    // Ensure utcOffset is set if timezone is set
    if (values.timezone && !values.utcOffset) {
      toast({
        title: "Missing UTC Offset",
        description: "Please wait for the timezone offset to load, or try selecting the timezone again.",
        variant: "destructive",
      });
      setIsSubmitting(false);
      return;
    }

    // Prepare data for mutation - convert empty strings to null/undefined for optional fields
    // For avatarUrl: use null when removed (not undefined) to explicitly clear it in the database
    const avatarUrlValue = values.avatarUrl && values.avatarUrl.trim() !== "" 
      ? values.avatarUrl.trim() 
      : null; // Use null instead of undefined to explicitly clear the field
    
    // Format birthday as YYYY-MM-DD string in local timezone to avoid timezone shift issues
    // When a Date object is converted to ISO string, it uses UTC which can shift the date back by a day
    const formatBirthdayForSubmission = (date: Date | undefined): string | undefined => {
      if (!date) return undefined;
      // Use local timezone components to avoid UTC conversion issues
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    
    const mutationData: any = {
      firstName: values.firstName,
      lastName: values.lastName,
      company: values.company || undefined,
      phone: values.phone,
      country: values.country && values.country.trim() !== "" ? values.country : undefined,
      ageGroup: values.ageGroup,
      gender: values.gender !== undefined && values.gender !== null ? values.gender : undefined,
      birthday: formatBirthdayForSubmission(values.birthday),
      timezone: values.timezone,
      utcOffset: values.utcOffset,
      // Always include avatarUrl in mutation data (null when removed, URL when set)
      avatarUrl: avatarUrlValue,
    };

    console.log("📤 Sending mutation data:", mutationData);
    setIsSubmitting(true);
    updateProfileMutation.mutate(mutationData);
  }

  // Handle form submission errors
  const onError = (errors: any) => {
    console.error("Form validation errors:", errors);
    toast({
      title: "Validation Error",
      description: "Please check the form for errors and try again.",
      variant: "destructive",
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-pulse">Loading profile...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-red-500">
          <p className="font-semibold">Error loading profile</p>
          <p className="text-sm mt-2">Please try refreshing the page</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-muted-foreground">
          <p>No user data found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6 p-4 sm:p-6 shadow-[0_-4px_33px_0_rgba(0,0,0,0.05)] rounded-xl">
          <h1 className="text-xl font-bold text-gray-900">Profile Settings</h1>
        </div>

        {/* Profile Section */}
        <div className="px-4 sm:px-6">
          <form onSubmit={handleSubmit(onSubmit, onError)} className="space-y-6">
            <Card className="rounded-xl">
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>
                  Update your profile details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
            {/* Profile Image Upload */}
            <div className="flex flex-col items-start gap-4">
              <Label>Profile Picture</Label>
              <div className="flex items-center gap-4">
                {/* Avatar Display */}
                <div className="relative">
                  {(() => {
                    // Always use user.avatarUrl from database as primary source (avatar_url field)
                    // avatarPreview is only for temporary preview during upload
                    const rawUrl = user?.avatarUrl && user.avatarUrl !== null && typeof user.avatarUrl === 'string' && user.avatarUrl.trim() !== ""
                      ? user.avatarUrl
                      : (avatarPreview && avatarPreview !== null && typeof avatarPreview === 'string' && avatarPreview.trim() !== "" ? avatarPreview : null);
                    
                    // Convert storage URL to public URL if needed
                    const displayUrl = convertAvatarUrlToPublic(rawUrl);
                    
                    return displayUrl ? (
                      <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-gray-200">
                        {/* Use regular img tag like files page, not Next.js Image component */}
                        <img
                          src={displayUrl}
                          alt="Profile"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            console.error("Avatar image failed to load:", displayUrl, e);
                            // If image fails to load, fall back to initials
                            // Only set to null if it's actually a URL (not a data URL)
                            if (displayUrl && !displayUrl.startsWith('data:')) {
                              setAvatarPreview(null);
                            }
                          }}
                        />
                      </div>
                    ) : (
                      <div className={`w-24 h-24 rounded-full bg-gradient-to-br ${getAvatarColor()} flex items-center justify-center text-white font-semibold text-2xl border-2 border-gray-200`}>
                        {getInitials()}
                      </div>
                    );
                  })()}
                  {isUploadingAvatar && (
                    <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
                      <Loader2 className="h-6 w-6 text-white animate-spin" />
                    </div>
                  )}
                </div>
                
                {/* Upload Controls */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="avatar-upload"
                      className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isUploadingAvatar ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 mr-2" />
                          {avatarPreview ? "Change Photo" : "Upload Photo"}
                        </>
                      )}
                    </label>
                    <input
                      id="avatar-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      onChange={handleAvatarFileSelect}
                      className="hidden"
                      disabled={isUploadingAvatar}
                    />
                    {avatarPreview && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleRemoveAvatar}
                        disabled={isUploadingAvatar}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <X className="w-4 h-4 mr-2" />
                        Remove
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    JPG, PNG, GIF or WebP. Max size 5MB.
                  </p>
                </div>
              </div>
            </div>

            {/* Email (read-only from Clerk) */}
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={clerkUser?.email || ""}
                disabled
                className="bg-muted"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Email cannot be changed here
              </p>
            </div>

            {/* First Name and Last Name */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  {...register("firstName")}
                  placeholder="John"
                  className={errors.firstName ? "border-red-500" : ""}
                />
                {errors.firstName && (
                  <p className="text-sm text-red-500 mt-1">{errors.firstName.message || "Invalid value"}</p>
                )}
              </div>

              <div>
                <Label htmlFor="lastName">Last Name *</Label>
                <Input
                  id="lastName"
                  {...register("lastName")}
                  placeholder="Doe"
                  className={errors.lastName ? "border-red-500" : ""}
                />
                {errors.lastName && (
                  <p className="text-sm text-red-500 mt-1">{errors.lastName.message || "Invalid value"}</p>
                )}
              </div>
            </div>

            {/* Company */}
            <div>
              <Label htmlFor="company">Company (Optional)</Label>
              <Input
                id="company"
                {...register("company")}
                placeholder="Acme Inc."
              />
            </div>

            {/* Phone */}
            <div>
              <Label htmlFor="phone">WhatsApp Phone Number *</Label>
              <Input
                id="phone"
                {...register("phone")}
                placeholder="+27 82 123 4567"
                className={errors.phone ? "border-red-500" : ""}
              />
              {errors.phone && (
                <p className="text-sm text-red-500 mt-1">{errors.phone.message || "Invalid value"}</p>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                {user?.phoneVerified
                  ? "✓ This number is verified for WhatsApp calendar commands"
                  : "This number will be used for WhatsApp calendar voice commands"
                }
              </p>
            </div>

            {/* Country and Age Group */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="country">Country (Optional)</Label>
                <Select
                  key={`country-${country || 'empty'}`}
                  value={country || ""}
                  onValueChange={(value) => {
                    console.log("Country onValueChange called with:", value);
                    setValue("country", value, { shouldValidate: true, shouldDirty: true });
                  }}
                >
                  <SelectTrigger className={errors.country ? "border-red-500" : ""}>
                    <SelectValue placeholder="Select country" />
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTRY_OPTIONS.map((countryOption) => (
                      <SelectItem key={countryOption} value={countryOption}>
                        {countryOption}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.country && (
                  <p className="text-sm text-red-500 mt-1">{errors.country.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="ageGroup">Age Group *</Label>
                <Select
                  key={`ageGroup-${ageGroup || 'empty'}`}
                  value={ageGroup || "26-35"}
                  onValueChange={(value) => {
                    console.log("AgeGroup onValueChange called with:", value);
                    setValue("ageGroup", value as "18-25" | "26-35" | "36-45" | "46 and over", { shouldValidate: true, shouldDirty: true });
                  }}
                >
                  <SelectTrigger className={errors.ageGroup ? "border-red-500" : ""}>
                    <SelectValue placeholder="Select age group" />
                  </SelectTrigger>
                  <SelectContent>
                    {AGE_GROUP_OPTIONS.map((ageOption) => (
                      <SelectItem key={ageOption} value={ageOption}>
                        {ageOption}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.ageGroup && (
                  <p className="text-sm text-red-500 mt-1">{errors.ageGroup.message}</p>
                )}
              </div>
            </div>

            {/* Gender and Birthday */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="gender">Gender (Optional)</Label>
                <Select
                  key={`gender-${gender || 'empty'}`}
                  value={gender || "none"}
                  onValueChange={(value) => {
                    console.log("Gender onValueChange called with:", value);
                    // If "none" is selected, set to undefined; otherwise use the enum value
                    if (value === "none" || value === "") {
                      setValue("gender", undefined, { shouldValidate: true, shouldDirty: true });
                    } else {
                      setValue("gender", value as "male" | "female" | "other" | "prefer_not_to_say", { shouldValidate: true, shouldDirty: true });
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select gender (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {GENDER_OPTIONS.map((genderOption) => (
                      <SelectItem key={genderOption} value={genderOption}>
                        {genderOption.replace(/_/g, " ").replace(/\b\w/g, (l: string) => l.toUpperCase())}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="birthday">Birthday (Optional)</Label>
                <Popover open={birthdayPopoverOpen} onOpenChange={setBirthdayPopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {birthday ? format(birthday, "PPP") : <span>Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto overflow-hidden p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={birthday}
                      defaultMonth={birthday ?? new Date()}
                      onSelect={(date: Date | undefined) => {
                        setValue("birthday", date ?? undefined)
                        setBirthdayPopoverOpen(false)
                      }}
                      captionLayout="dropdown"
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {/* Timezone */}
            <div>
              <Label htmlFor="timezone">Timezone *</Label>
              <Select
                key={`timezone-${timezone || 'empty'}`}
                value={timezone || ""}
                onValueChange={async (value) => {
                  setValue("timezone", value, { shouldValidate: true, shouldDirty: true });
                  // Immediately fetch UTC offset when timezone changes
                  try {
                    const queryOpts = trpc.user.getTimezoneDetails.queryOptions({ timezone: value });
                    const result = await queryClient.fetchQuery(queryOpts);
                    if (result.utcOffset) {
                      console.log("Timezone changed to:", value, "Setting utcOffset to:", result.utcOffset);
                      setValue("utcOffset", result.utcOffset, { shouldValidate: true, shouldDirty: true });
                    } else {
                      console.warn("No utcOffset returned for timezone:", value);
                    }
                  } catch (error) {
                    console.error("Failed to fetch UTC offset:", error);
                    toast({
                      title: "Failed to fetch timezone offset",
                      description: "Please try selecting the timezone again.",
                      variant: "destructive",
                    });
                  }
                }}
              >
                <SelectTrigger className={errors.timezone ? "border-red-500" : ""}>
                  <SelectValue placeholder="Select timezone" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {timezones.length > 0 ? (
                    timezones.map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz.replace(/_/g, " ")}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value={timezone || ""} disabled>
                      {timezone || "Loading timezones..."}
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              {errors.timezone && (
                <p className="text-sm text-red-500 mt-1">{errors.timezone.message}</p>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                Your timezone helps us schedule events at the right time
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Account Info 
        <Card>
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
            <CardDescription>
              Your account details
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">User ID</p>
                <p className="font-mono">{user?.id}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Account Created</p>
                <p>{user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "N/A"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Phone Verified</p>
                <p className={user?.phoneVerified ? "text-green-600" : "text-yellow-600"}>
                  {user?.phoneVerified ? "Verified" : "Not Verified"}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Last Updated</p>
                <p>{user?.updatedAt ? new Date(user.updatedAt).toLocaleDateString() : "N/A"}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        */}

            {/* Save Button */}
            <div className="flex justify-end">
              <Button
                type="submit"
                variant="blue-primary"
                disabled={isSubmitting || isFormSubmitting}
                size="lg"
              >
                {isSubmitting || isFormSubmitting ? "Saving..." : "Save Changes"}
              </Button>
            </div>
            {/* Debug: Show form errors */}
            {Object.keys(errors).length > 0 && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm font-semibold text-red-800 mb-2">Form Validation Errors:</p>
                <ul className="list-disc list-inside text-sm text-red-700 space-y-1">
                  {Object.entries(errors).map(([key, error]: [string, any]) => (
                    <li key={key}>
                      {key}: {error?.message || "Invalid value"}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}