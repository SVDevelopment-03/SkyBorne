/* eslint-disable @typescript-eslint/no-explicit-any */

"use client";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/heading";
import { ClockIcon, DashboardCalenderIcon } from "@/icons/dashboardIcon";
import { useJoinMeetingMutation } from "@/store/api/meetingApi";
import { SessionProps } from "@/types/home.type";
import Image from "next/image";
import toast from "react-hot-toast";
import { ZoomSessionFlow } from "./ZoomSessionFlow";
import { useState } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Calendar, Clock, PlayCircle, Users } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const SessionCard = ({
  meetingId,
  userId,
  startTime,
  joined,
  meetingStatus,
  region, 
  trainer,
  isLive,
  participants,
  participantsCount,
  image,
  time,
  date,
  title,
  duration,
}: SessionProps) => {

  const classItem = {
    meetingId,
    userId,
    joined,
    participants,
    participantsCount,
    image,
    time,
    startTime,
    date,
    title,
    duration,
    trainer,
  };

  const [joinMeeting, { isLoading: isJoining }] = useJoinMeetingMutation();
  const [showZoomFlow, setShowZoomFlow] = useState(false);
  const [selectedClass, setSelectedClass] = useState<any>(null);
  const [showClassModal, setShowClassModal] = useState(false);
  const [showVideoPlayer, setShowVideoPlayer] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const authUser = useSelector((state: RootState) => state.auth.user);
  const allowAppJoin =
    authUser?.role === "admin" || authUser?.role === "trainer";



// ✅ Better - open popup immediately, then do async work
const handleJoin = async (joinMode: "browser" | "app" = "browser") => {
  if (String(meetingStatus || "").toLowerCase() === "completed") {
    toast.error("meeting is completed by trainer please watch recording");
    return;
  }

  if (!meetingId || !userId || !region) {
    toast.error("Missing meeting or user information");
    return;
  }

  // Open popup FIRST (synchronously)
  const popup = window.open(
    "",
    "zoomMeetingPopup",
    "width=1000,height=700,left=200,top=100,toolbar=no,menubar=no,scrollbars=yes,resizable=yes"
  );

  if (!popup) {
    toast.error("Popup blocked. Please allow popups for this site.");
    return;
  }

  try {
    const res = await joinMeeting({ meetingId, userId, region }).unwrap();
    const { accessUrl: joinUrl, appAccessUrl, mode } = res?.data;
    const targetUrl =
      joinMode === "app" ? appAccessUrl || joinUrl : joinUrl;

    if (!targetUrl) {
      toast.error("Access URL not found. Please verify your subscription and available credits.");
      popup.close();
      return;
    }

    if (mode === 'live') {
      popup.location.href = targetUrl;
      toast.success(
        joinMode === "app" ? "Opening Zoom app..." : "Joining meeting...",
      );
    } else {
      popup.close();
      setVideoUrl(joinUrl);
      setShowVideoPlayer(true);
    }
  } catch (err: any) {
    console.error("Join meeting error:", err);
    popup?.close();
    const message =
      err?.data?.message ||
      err?.message ||
      "Failed to join meeting. Please check your subscription and try again.";
    toast.error(message);
  }
};



  const handleJoinClass = (classItem: any) => {
    setSelectedClass(classItem);
    setShowClassModal(true);
    toast.success(`You're set for ${classItem?.title}!`);
  };

  const handleCancelClass = (classItem: any) => {
    toast.error(`${classItem.name} has been cancelled`);
  };

  const handleRescheduleClass = (classItem: any) => {
    toast.success(`Rescheduling ${classItem.name}...`);
  };

  return (
    <div className="bg-[#FFF4F0] p-[11px] rounded-[15px] flex items-start justify-between gap-2 sm:gap-3 w-full">
      <div className="flex items-center gap-2.5 sm:gap-[15px] min-w-0 flex-1">
        <Image
          className="rounded-[10px] bg-white shrink-0 object-cover w-[64px] h-[64px] sm:w-[131px] sm:h-[108px]"
          src={image}
          alt="session"
          height={108}
          width={131}
        />

        <div className="flex flex-col gap-3 sm:gap-4.5 min-w-0">
          <div className="flex flex-col gap-1 min-w-0">
            <Typography
              title={title}
              type="lg"
              cssClass="text-[15px]! leading-snug! sm:text-lg! md:text-[20px]! text-[#0A0A0A]! break-words"
            />

            <Typography
              title={
                <div className="flex items-center gap-1">
                  <ClockIcon />
                  <span className="text-xs sm:text-sm text-[#313131] whitespace-nowrap">
                    {time} · {duration}
                  </span>
                </div>
              }
              type="theme"
            />
          </div>

          <Button
            variant={"outlineGradientRect"}
            className="max-w-[85px]"
            onClick={() => handleJoinClass(classItem)}
            disabled={
              isJoining || joined || String(meetingStatus || "").toLowerCase() === "completed"
            }
          >
            {isJoining ? "Loading..." : joined ? "Joined" : "Join now"}
          </Button>
        </div>
      </div>

      <div className="flex flex-col items-end justify-between h-full gap-10 shrink-0">
        {/* DATE - Now displays the corrected date from parent */}
        <div className="rounded-[10px] bg-white px-2 py-1.5 sm:px-3 sm:py-2 flex items-center gap-1.25 whitespace-nowrap">
          <DashboardCalenderIcon />
          <Typography
            title={date}
            type="lg"
            cssClass="text-xs! sm:text-sm! text-[#313131]! whitespace-nowrap"
          />
        </div>

        {/* PARTICIPANTS */}
        <div className="flex items-center gap-2">
          {participants?.slice(0, 2).map((p, index) => (
            <div
              key={index}
              className={`${
                index === 0 ? "" : "-ml-6"
              } size-7.5 rounded-full overflow-hidden hover:scale-105 transition cursor-pointer`}
            >
              <Image
                src={p.avatar || "/images/default-avatar.png"}
                alt={p.name || "avatar"}
                width={30}
                height={30}
                className="object-cover"
              />
            </div>
          ))}

          {participantsCount > 2 && (
            <div className="-ml-6 size-7.5 rounded-full bg-[#494949] text-xs font-semibold font-montserrat text-white flex items-center justify-center hover:scale-105 transition cursor-pointer">
              {participantsCount > 2
                ? participantsCount - 2 + "+"
                : participantsCount}
            </div>
          )}

          {participantsCount > 2 && (
            <Typography
              title="Joined"
              cssClass="-ml-1 text-sm! text-[#313131]!"
            />
          )}
        </div>
      </div>

      {/* Class Details Modal */}
      <Dialog open={showClassModal} onOpenChange={setShowClassModal}>
        <DialogContent className="border-[#f0ccc4]">
          <DialogHeader>
            <DialogTitle className="text-[#494949]">
              Session Details
            </DialogTitle>
            <DialogDescription>
              {" You're all set for"} {selectedClass?.title ?? title}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-gradient-to-br from-[#fef9f5] to-[#ffe8e8] rounded-xl">
              <div className="flex items-center gap-3 mb-4">
                <Avatar className="w-14 h-14">
                  <AvatarFallback className="bg-gradient-to-br from-[#b95e82] to-[#d97ba3] text-white">
                    {selectedClass?.trainer
                      ?.split(" ")
                      ?.map((n: string) => n[0])
                      .join("")
                      .toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  {selectedClass?.trainer ? (
                    <p className="text-[#494949]">{selectedClass?.trainer}</p>
                  ) : (
                    <p className="text-sm text-[#717182]">Instructor</p>
                  )}
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-[#717182]">
                  <Calendar className="w-4 h-4" />
                  {selectedClass?.date} {selectedClass?.time}
                </div>
                <div className="flex items-center gap-2 text-[#717182]">
                  <Clock className="w-4 h-4" />
                  {selectedClass?.duration}
                </div>
                {/* {selectedClass?.participants && <div className="flex items-center gap-2 text-[#717182]">
                  <Users className="w-4 h-4" />
                  {selectedClass?.participants}
                </div>} */}
              </div>
            </div>
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-900">
                <strong>Reminder:</strong> Please join the session 5 minutes
                early to set up your space and equipment.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowClassModal(false)}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm! font-medium transition-all shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive border bg-background text-foreground hover:bg-[#f0ccc4]! hover:border-[#f0ccc4]! hover:text-accent-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50 h-9 px-4! py-2! has-[>svg]:px-3 border-[#e8eeea]"
            >
              Close
            </Button>
            <Button
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm! font-satoshi-500! transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive text-primary-foreground hover:bg-primary/90 h-9 px-4! py-2! has-[>svg]:px-3 bg-gradient-to-r from-[#b95e82] to-[#d97ba3]"
              onClick={() => {
                toast.success("Opening session...");
                setShowClassModal(false);
                setShowZoomFlow(true);
              }}
            >
              <PlayCircle className="w-4 h-4 mr-2" />
              Join Session
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Zoom Session Flow */}
      <ZoomSessionFlow
        isOpen={showZoomFlow}
        isLive={isLive}
        allowAppJoin={allowAppJoin}
        joinMeeting={handleJoin}
        onClose={() => setShowZoomFlow(false)}
        session={selectedClass}
      />
      {showVideoPlayer && (
  <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
    <div className="bg-white w-[90%] max-w-4xl rounded-lg p-4">
      <button
        className="mb-3 text-right w-full"
        onClick={() => setShowVideoPlayer(false)}
      >
        Close
      </button>

      <video
        src={videoUrl as string}
        controls
        autoPlay
        playsInline
        crossOrigin="anonymous"
        className="w-full rounded-lg"
      />
    </div>
  </div>
)}


    </div>
  );
};

export default SessionCard;
