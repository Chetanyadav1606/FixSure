"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Headphones, MessageCircle, Phone, X } from "lucide-react";

export function FloatingConcierge() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-5 right-5 z-30 hidden sm:flex flex-col items-end gap-2">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.18 }}
            className="w-60 rounded-2xl border border-gold-500/30 bg-navy-950/95 p-3.5 text-white shadow-2xl backdrop-blur-xl"
          >
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gold-400">
              Doorstep Concierge
            </p>
            <p className="mt-1 text-xs text-slate-300">
              Speak directly with our repair desk or message on WhatsApp.
            </p>
            <div className="mt-3 space-y-2">
              <a
                href="tel:+919152613559"
                className="flex items-center justify-center gap-2 rounded-xl bg-gold-500 py-2 text-xs font-bold text-navy-950 transition hover:bg-gold-400"
              >
                <Phone className="h-3.5 w-3.5" />
                <span className="tabular-inr">Call 9152613559</span>
              </a>
              <a
                href="https://wa.me/919152613559?text=Hi%20FixSure%2C%20I%20would%20like%20to%20book%20a%20doorstep%20repair."
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-600/90 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp 9152613559</span>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open FixSure Concierge"
        className="flex h-12 w-12 items-center justify-center rounded-full border border-gold-500/50 bg-navy-900 text-gold-400 shadow-2xl transition hover:scale-105 hover:bg-royal-700"
      >
        {open ? <X className="h-5 w-5" /> : <Headphones className="h-5 w-5" />}
      </button>
    </div>
  );
}
