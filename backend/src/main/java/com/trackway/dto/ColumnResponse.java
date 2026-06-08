package com.trackway.dto;

import com.trackway.entity.BoardColumn;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
@AllArgsConstructor
public class ColumnResponse {
    private Long id;
    private String name;
    private Integer position;
    private Integer wipLimit;
    private List<TaskResponse> tasks;

    public static ColumnResponse from(BoardColumn column) {
        return ColumnResponse.builder()
                .id(column.getId())
                .name(column.getName())
                .position(column.getPosition())
                .wipLimit(column.getWipLimit())
                .tasks(column.getTasks().stream().map(TaskResponse::from).toList())
                .build();
    }
}
