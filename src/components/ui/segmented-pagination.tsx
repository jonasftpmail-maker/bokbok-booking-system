import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useMemo } from 'react';

interface SegmentedPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

const PAGES_PER_SEGMENT = 10;

export function SegmentedPagination({
  currentPage,
  totalPages,
  onPageChange,
  className = ""
}: SegmentedPaginationProps) {
  // Calculate current segment and segment bounds
  const { currentSegment, segmentStart, segmentEnd, totalSegments } = useMemo(() => {
    const currentSegment = Math.ceil(currentPage / PAGES_PER_SEGMENT);
    const segmentStart = (currentSegment - 1) * PAGES_PER_SEGMENT + 1;
    const segmentEnd = Math.min(currentSegment * PAGES_PER_SEGMENT, totalPages);
    const totalSegments = Math.ceil(totalPages / PAGES_PER_SEGMENT);
    
    return { currentSegment, segmentStart, segmentEnd, totalSegments };
  }, [currentPage, totalPages]);

  // Generate page numbers for current segment
  const pageNumbers = useMemo(() => {
    return Array.from(
      { length: segmentEnd - segmentStart + 1 }, 
      (_, i) => segmentStart + i
    );
  }, [segmentStart, segmentEnd]);

  // Navigation handlers
  const goToPreviousPage = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  const goToPreviousSegment = () => {
    if (currentSegment > 1) {
      const previousSegmentLastPage = (currentSegment - 1) * PAGES_PER_SEGMENT;
      onPageChange(previousSegmentLastPage);
    }
  };

  const goToNextSegment = () => {
    if (currentSegment < totalSegments) {
      const nextSegmentFirstPage = currentSegment * PAGES_PER_SEGMENT + 1;
      onPageChange(nextSegmentFirstPage);
    }
  };

  if (totalPages <= 1) return null;

  return (
    <div className={`flex items-center justify-center space-x-2 ${className}`}>
      {/* Previous Page */}
      <Button
        variant="outline"
        size="sm"
        onClick={goToPreviousPage}
        disabled={currentPage === 1}
        className="h-8"
      >
        <ChevronLeft className="w-4 h-4 mr-1" />
        Previous
      </Button>

      {/* Previous Segment */}
      {currentSegment > 1 && (
        <Button
          variant="outline"
          size="sm"
          onClick={goToPreviousSegment}
          className="h-8"
          title={`Go to pages ${(currentSegment - 2) * PAGES_PER_SEGMENT + 1}-${(currentSegment - 1) * PAGES_PER_SEGMENT}`}
        >
          <ChevronsLeft className="w-4 h-4" />
        </Button>
      )}

      {/* Segment Info */}
      <div className="flex items-center space-x-1">
        <span className="text-sm text-muted-foreground px-2">
          {segmentStart}-{segmentEnd} of {totalPages}
        </span>
      </div>

      {/* Page Numbers in Current Segment */}
      <div className="flex items-center space-x-1">
        {pageNumbers.map((page) => (
          <Button
            key={page}
            variant={page === currentPage ? "default" : "outline"}
            size="sm"
            onClick={() => onPageChange(page)}
            className="w-8 h-8 p-0"
          >
            {page}
          </Button>
        ))}
      </div>

      {/* Next Segment */}
      {currentSegment < totalSegments && (
        <Button
          variant="outline"
          size="sm"
          onClick={goToNextSegment}
          className="h-8"
          title={`Go to pages ${currentSegment * PAGES_PER_SEGMENT + 1}-${Math.min((currentSegment + 1) * PAGES_PER_SEGMENT, totalPages)}`}
        >
          <ChevronsRight className="w-4 h-4" />
        </Button>
      )}

      {/* Next Page */}
      <Button
        variant="outline"
        size="sm"
        onClick={goToNextPage}
        disabled={currentPage === totalPages}
        className="h-8"
      >
        Next
        <ChevronRight className="w-4 h-4 ml-1" />
      </Button>
    </div>
  );
}