import React from "react";
import { AppState } from "../App";

interface ControlPanelProps {
  config: AppState;
  onChange: (key: keyof AppState, value: number | boolean) => void;
  onTrigger: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  config,
  onChange,
  onTrigger,
}) => {
  return (
    <div className="absolute top-4 right-4 w-80 max-h-[90vh] overflow-y-auto bg-slate-900/90 backdrop-blur-md border border-slate-700 rounded-lg p-6 shadow-2xl text-slate-100 z-10 custom-scrollbar">
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 3px; }
      `}</style>

      <h2 className="text-xl font-bold mb-1 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
        Geometry Deformation
      </h2>
      <p className="text-xs text-slate-400 mb-6">
        Non-linear vertex displacement
      </p>

      <div className="space-y-6">
        {/* === SHAPE SECTION === */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Shape Config
          </h3>

          {/* Segments Control */}
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <label className="font-medium text-slate-300">Subdivisions</label>
              <span className="font-mono text-blue-400">{config.segments}</span>
            </div>
            <input
              type="range"
              min="2"
              max="200"
              step="1"
              value={config.segments}
              onChange={(e) => onChange("segments", parseInt(e.target.value))}
              className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
          </div>

          {/* Threshold Control */}
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <label className="font-medium text-slate-300">
                Start Threshold (Y)
              </label>
              <span className="font-mono text-blue-400">
                {config.threshold.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={config.threshold}
              onChange={(e) =>
                onChange("threshold", parseFloat(e.target.value))
              }
              className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
            />
          </div>

          {/* Static Strength Control */}
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <label className="font-medium text-slate-300">
                Static Strength
              </label>
              <span className="font-mono text-blue-400">
                {config.strength.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="5"
              step="0.1"
              value={config.strength}
              onChange={(e) => onChange("strength", parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
            />
          </div>

          {/* Exponent Control */}
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <label className="font-medium text-slate-300">
                Non-Linear Power
              </label>
              <span className="font-mono text-blue-400">
                {config.exponent.toFixed(1)}
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              step="0.1"
              value={config.exponent}
              onChange={(e) => onChange("exponent", parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
            />
          </div>

          {/* New Deformation Animation Settings */}
          <div className="p-3 bg-slate-800/50 rounded-md border border-slate-700/50 space-y-3 mt-2">
            <div className="text-[10px] font-bold text-purple-400 uppercase">
              Anim: Strength Params
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Max Strength
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={config.deformationMaxStrength}
                  onChange={(e) =>
                    onChange(
                      "deformationMaxStrength",
                      parseFloat(e.target.value)
                    )
                  }
                  className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs text-purple-400"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-2">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Expand Duration (s)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={config.deformationExpandDuration}
                  onChange={(e) =>
                    onChange(
                      "deformationExpandDuration",
                      parseFloat(e.target.value)
                    )
                  }
                  className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs text-purple-400"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Shrink Duration (s)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={config.deformationShrinkDuration}
                  onChange={(e) =>
                    onChange(
                      "deformationShrinkDuration",
                      parseFloat(e.target.value)
                    )
                  }
                  className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs text-purple-400"
                />
              </div>
            </div>
          </div>
        </div>

        <hr className="border-slate-800" />

        {/* === WOBBLE ANIMATION SECTION === */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Wobble Animation
          </h3>

          {/* Mix Time */}
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <label className="font-medium text-slate-300">
                Mix Time (Delay)
              </label>
              <span className="font-mono text-emerald-400">
                {config.wobbleMixTime.toFixed(1)}s
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="3"
              step="0.1"
              value={config.wobbleMixTime}
              onChange={(e) =>
                onChange("wobbleMixTime", parseFloat(e.target.value))
              }
              className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
          </div>

          {/* Max Angle */}
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <label className="font-medium text-slate-300">Max Angle</label>
              <span className="font-mono text-emerald-400">
                {config.wobbleMaxAngle}°
              </span>
            </div>
            <input
              type="range"
              min="5"
              max="90"
              step="1"
              value={config.wobbleMaxAngle}
              onChange={(e) =>
                onChange("wobbleMaxAngle", parseFloat(e.target.value))
              }
              className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
          </div>

          {/* Duration */}
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <label className="font-medium text-slate-300">Duration</label>
              <span className="font-mono text-emerald-400">
                {config.wobbleDuration.toFixed(1)}s
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              step="0.5"
              value={config.wobbleDuration}
              onChange={(e) =>
                onChange("wobbleDuration", parseFloat(e.target.value))
              }
              className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
          </div>

          {/* Frequencies */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-400">
                Start Freq
              </label>
              <input
                type="number"
                step="0.1"
                value={config.wobbleFreqStart}
                onChange={(e) =>
                  onChange("wobbleFreqStart", parseFloat(e.target.value))
                }
                className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-center text-emerald-400 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-400">
                End Freq
              </label>
              <input
                type="number"
                step="0.1"
                value={config.wobbleFreqEnd}
                onChange={(e) =>
                  onChange("wobbleFreqEnd", parseFloat(e.target.value))
                }
                className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-center text-emerald-400 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        <hr className="border-slate-800" />

        {/* Wireframe Toggle */}
        <div className="flex items-center justify-between mb-4">
          <label className="font-medium text-sm text-slate-300">
            Show Wireframe
          </label>
          <button
            onClick={() => onChange("wireframe", !config.wireframe)}
            className={`w-12 h-6 rounded-full transition-colors duration-200 ease-in-out relative ${
              config.wireframe ? "bg-blue-600" : "bg-slate-700"
            }`}
          >
            <div
              className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform duration-200 ${
                config.wireframe ? "translate-x-6" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {/* MASTER PLAY BUTTON */}
        <button
          onClick={onTrigger}
          className="w-full py-3 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-400 hover:via-purple-400 hover:to-pink-400 text-white font-bold rounded-lg shadow-lg transform active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          <span className="text-xl">▶</span> Play Combined Animation
        </button>
      </div>
    </div>
  );
};
