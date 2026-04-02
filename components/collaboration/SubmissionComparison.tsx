import React from 'react';
import { Eye, Copy, Download } from 'lucide-react';
import { toast } from 'sonner';

interface ReviewScores {
  readability?: number;
  robustness?: number;
  simplicity?: number;
}

interface SubmissionData {
  id: string;
  userId: string;
  userName: string;
  artifacts: string;
  notes: string;
  reviewScores?: ReviewScores;
  createdAt: string;
}

interface SubmissionComparisonProps {
  submission1?: SubmissionData;
  submission2?: SubmissionData;
  isLoading?: boolean;
}

export default function SubmissionComparison({
  submission1,
  submission2,
  isLoading = false,
}: SubmissionComparisonProps) {
  const copyToClipboard = (text: string, author: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${author}'s code copied to clipboard!`);
  };

  const downloadAsText = (content: string, filename: string) => {
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content));
    element.setAttribute('download', filename);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    toast.success(`Downloaded ${filename}`);
  };

  const renderArtifacts = (artifacts: string) => {
    // Check if it's a GitHub URL
    if (artifacts.includes('github.com')) {
      return (
        <a
          href={artifacts}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:underline flex items-center gap-2"
        >
          <Eye className="w-4 h-4" />
          View on GitHub
        </a>
      );
    }

    // Otherwise render as code preview
    return (
      <div className="bg-gray-900 text-gray-100 rounded-lg p-4 font-mono text-sm overflow-x-auto max-h-96">
        <pre>{artifacts}</pre>
      </div>
    );
  };

  const renderScores = (scores?: ReviewScores) => {
    if (!scores) {
      return (
        <div className="text-gray-500 text-sm italic">Not rated yet</div>
      );
    }

    const avg = Math.round(
      ((scores.readability || 0) + (scores.robustness || 0) + (scores.simplicity || 0)) / 3
    );

    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-gray-600 w-20">Readability:</span>
          <div className="flex-1 flex items-center gap-2">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-500 h-2 rounded-full"
                style={{ width: `${(scores.readability || 0) * 10}%` }}
              />
            </div>
            <span className="text-sm font-semibold text-blue-600">{scores.readability}/10</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-gray-600 w-20">Robustness:</span>
          <div className="flex-1 flex items-center gap-2">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-green-500 h-2 rounded-full"
                style={{ width: `${(scores.robustness || 0) * 10}%` }}
              />
            </div>
            <span className="text-sm font-semibold text-green-600">{scores.robustness}/10</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-gray-600 w-20">Simplicity:</span>
          <div className="flex-1 flex items-center gap-2">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-purple-500 h-2 rounded-full"
                style={{ width: `${(scores.simplicity || 0) * 10}%` }}
              />
            </div>
            <span className="text-sm font-semibold text-purple-600">{scores.simplicity}/10</span>
          </div>
        </div>
        <div className="mt-3 p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
          <div className="text-center">
            <p className="text-xs text-gray-600">Average Score</p>
            <p className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">
              {avg}/10
            </p>
          </div>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="grid md:grid-cols-2 gap-6">
        {[1, 2].map((i) => (
          <div key={i} className="bg-gray-100 rounded-lg p-6 animate-pulse">
            <div className="h-8 bg-gray-300 rounded w-1/2 mb-4" />
            <div className="space-y-3">
              <div className="h-4 bg-gray-300 rounded w-full" />
              <div className="h-40 bg-gray-300 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-bold text-gray-900 mb-6">Compare Implementations</h3>
        <p className="text-sm text-gray-600 mb-6">
          Review both solutions side-by-side to make an informed decision
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Submission 1 */}
        {submission1 && (
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <h4 className="text-lg font-bold text-gray-900">{submission1.userName}</h4>
              <span className="text-xs text-gray-600">
                Submitted {new Date(submission1.createdAt).toLocaleDateString()}
              </span>
            </div>

            {/* Artifacts */}
            <div className="mb-6">
              <h5 className="text-sm font-semibold text-gray-900 mb-3">Implementation</h5>
              <div className="mb-3">{renderArtifacts(submission1.artifacts)}</div>

              {submission1.artifacts.includes('github.com') ? (
                <button
                  onClick={() => copyToClipboard(submission1.artifacts, submission1.userName)}
                  className="flex items-center gap-2 px-3 py-2 text-xs text-blue-600 hover:bg-blue-50 rounded transition-colors"
                >
                  <Copy className="w-4 h-4" />
                  Copy Link
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      copyToClipboard(
                        submission1.artifacts,
                        submission1.userName
                      )
                    }
                    className="flex items-center gap-2 px-3 py-2 text-xs text-blue-600 hover:bg-blue-50 rounded transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                    Copy
                  </button>
                  <button
                    onClick={() =>
                      downloadAsText(
                        submission1.artifacts,
                        `${submission1.userName}-solution.txt`
                      )
                    }
                    className="flex items-center gap-2 px-3 py-2 text-xs text-blue-600 hover:bg-blue-50 rounded transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </button>
                </div>
              )}
            </div>

            {/* Notes */}
            {submission1.notes && (
              <div className="mb-6">
                <h5 className="text-sm font-semibold text-gray-900 mb-3">Notes & Explanation</h5>
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm text-gray-700 whitespace-pre-wrap">
                  {submission1.notes}
                </div>
              </div>
            )}

            {/* Scores */}
            <div className="border-t border-gray-200 pt-4">
              <h5 className="text-sm font-semibold text-gray-900 mb-3">Ratings</h5>
              {renderScores(submission1.reviewScores)}
            </div>
          </div>
        )}

        {/* Submission 2 */}
        {submission2 && (
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <h4 className="text-lg font-bold text-gray-900">{submission2.userName}</h4>
              <span className="text-xs text-gray-600">
                Submitted {new Date(submission2.createdAt).toLocaleDateString()}
              </span>
            </div>

            {/* Artifacts */}
            <div className="mb-6">
              <h5 className="text-sm font-semibold text-gray-900 mb-3">Implementation</h5>
              <div className="mb-3">{renderArtifacts(submission2.artifacts)}</div>

              {submission2.artifacts.includes('github.com') ? (
                <button
                  onClick={() => copyToClipboard(submission2.artifacts, submission2.userName)}
                  className="flex items-center gap-2 px-3 py-2 text-xs text-blue-600 hover:bg-blue-50 rounded transition-colors"
                >
                  <Copy className="w-4 h-4" />
                  Copy Link
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      copyToClipboard(
                        submission2.artifacts,
                        submission2.userName
                      )
                    }
                    className="flex items-center gap-2 px-3 py-2 text-xs text-blue-600 hover:bg-blue-50 rounded transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                    Copy
                  </button>
                  <button
                    onClick={() =>
                      downloadAsText(
                        submission2.artifacts,
                        `${submission2.userName}-solution.txt`
                      )
                    }
                    className="flex items-center gap-2 px-3 py-2 text-xs text-blue-600 hover:bg-blue-50 rounded transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </button>
                </div>
              )}
            </div>

            {/* Notes */}
            {submission2.notes && (
              <div className="mb-6">
                <h5 className="text-sm font-semibold text-gray-900 mb-3">Notes & Explanation</h5>
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm text-gray-700 whitespace-pre-wrap">
                  {submission2.notes}
                </div>
              </div>
            )}

            {/* Scores */}
            <div className="border-t border-gray-200 pt-4">
              <h5 className="text-sm font-semibold text-gray-900 mb-3">Ratings</h5>
              {renderScores(submission2.reviewScores)}
            </div>
          </div>
        )}

        {/* No Submissions Yet */}
        {!submission1 && !submission2 && (
          <div className="col-span-2 bg-gray-50 border border-gray-200 rounded-lg p-12 text-center">
            <p className="text-gray-600">
              Waiting for both participants to submit their solutions...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
