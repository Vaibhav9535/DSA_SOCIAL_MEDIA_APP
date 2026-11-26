"""
engine/stack_ds.py
==================
LIFO Stack Data Structure implemented from first principles.

Used for:
1. Back navigation history (e.g. visiting student profiles, navigating backward).
2. Action / Undo history (e.g. undoing accidental connection request or post deletion).
"""

from typing import Any, Optional, List


class StackNode:
    """Node for a Singly Linked List backed Stack."""

    def __init__(self, data: Any):
        self.data = data
        self.next: Optional["StackNode"] = None


class CustomStack:
    """
    Last-In First-Out (LIFO) Stack implementation.
    Offers guaranteed O(1) push, O(1) pop, and O(1) peek operations.
    """

    def __init__(self):
        self._top: Optional[StackNode] = None
        self._size: int = 0

    def push(self, item: Any) -> None:
        """Pushes an element onto the stack in O(1) time."""
        new_node = StackNode(item)
        new_node.next = self._top
        self._top = new_node
        self._size += 1

    def pop(self) -> Any:
        """Removes and returns the topmost element in O(1) time."""
        if self.is_empty():
            raise IndexError("pop from empty stack")

        assert self._top is not None
        removed_data = self._top.data
        self._top = self._top.next
        self._size -= 1
        return removed_data

    def peek(self) -> Optional[Any]:
        """Returns the topmost element without removing it. O(1)"""
        if self.is_empty():
            return None
        assert self._top is not None
        return self._top.data

    def is_empty(self) -> bool:
        """Returns True if the stack has no elements."""
        return self._size == 0

    def __len__(self) -> int:
        return self._size

    def to_list(self) -> List[Any]:
        """Returns elements from top to bottom."""
        elements = []
        curr = self._top
        while curr:
            elements.append(curr.data)
            curr = curr.next
        return elements

    def clear(self) -> None:
        """Empties the stack."""
        self._top = None
        self._size = 0


class NavigationStack:
    """
    Tracks browser-like history of student profile visits for back navigation.
    """

    def __init__(self):
        self._history = CustomStack()

    def visit(self, view_state: Any) -> None:
        """Records a new state navigation."""
        self._history.push(view_state)

    def back(self) -> Optional[Any]:
        """Pops and returns the previous view state, or None if no history."""
        if self._history.is_empty():
            return None
        return self._history.pop()

    def current(self) -> Optional[Any]:
        """Returns the active view state."""
        return self._history.peek()

    def can_go_back(self) -> bool:
        return len(self._history) > 1


class UndoAction:
    """Represents an reversible action with inverse callback or data."""

    def __init__(self, action_type: str, payload: Any):
        self.action_type = action_type
        self.payload = payload


class UndoStack:
    """
    Maintains an undo history stack for reversible user operations.
    """

    def __init__(self, max_depth: int = 20):
        self._stack = CustomStack()
        self.max_depth = max_depth

    def record_action(self, action_type: str, payload: Any) -> None:
        """Records an action that can be undone."""
        self._stack.push(UndoAction(action_type, payload))

    def pop_action(self) -> Optional[UndoAction]:
        """Pops the most recent action to undo."""
        if self._stack.is_empty():
            return None
        return self._stack.pop()

    def can_undo(self) -> bool:
        return not self._stack.is_empty()
